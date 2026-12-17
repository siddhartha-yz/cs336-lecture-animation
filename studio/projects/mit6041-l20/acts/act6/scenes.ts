import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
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
// 1. Exact Analytical Distributions & Math Utilities (MIT 6.041 L20 Act 6)
//    Pure #000000 (except s47 300gsm paper), ZERO g.rect(), ZERO CJK,
//    ZERO b.t, uniform P(...), 100% word-clock locked.
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact Poisson(lambda) PMF for integer k >= 0. */
function poissonPmf(k: number, lambda: number): number {
  if (k < 0) return 0;
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / fact;
}

/** Precomputed log-factorial table for overflow-free Binomial(n, p) up to n = 1000. */
const LOG_FACT: readonly number[] = (() => {
  const out = new Array<number>(1005).fill(0);
  for (let i = 1; i < out.length; i++) out[i] = out[i - 1] + Math.log(i);
  return out;
})();

function binomialPmf(n: number, p: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logP =
    LOG_FACT[n] -
    LOG_FACT[k] -
    LOG_FACT[n - k] +
    k * Math.log(p) +
    (n - k) * Math.log(1 - p);
  return Math.exp(logP);
}

// Precomputed exact probability tables for Act 6 scenes
const POIS_1: readonly number[] = [0, 1, 2, 3, 4, 5, 6].map((k) => poissonPmf(k, 1));
const BINOM_500_P01: readonly number[] = (() => {
  const arr = new Array<number>(101).fill(0);
  for (let k = 0; k <= 100; k++) arr[k] = binomialPmf(500, 0.1, k);
  return arr;
})();
const BINOM_1000_P001: readonly number[] = [0, 1, 2, 3, 4, 5, 6].map((k) =>
  binomialPmf(1000, 0.001, k),
);
const BINOM_36_HALF: readonly number[] = (() => {
  const arr = new Array<number>(37).fill(0);
  for (let k = 0; k <= 36; k++) arr[k] = binomialPmf(36, 0.5, k);
  return arr;
})();

// ============================================================================
// 2. Pure-Geometry Drawing Primitives (ZERO g.rect() Anywhere!)
// ============================================================================

/** Clean 2D axes with generous +28px arrowhead clearance and zero dashed arrows. */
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
    gridAlpha = 0.09,
    tickSize = 20,
    tickOffset = 28,
    xTipExtra = 28,
    yTipExtra = 22,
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
  const lastTickX =
    xTicks.length > 0 ? Math.max(ax.x1, ax.px(xTicks[xTicks.length - 1]) + xTipExtra) : ax.x1 + xTipExtra;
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
    steps = 64,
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
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(Math.max(0, fn(xv)))));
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

/** Pure-poly vertical histogram bar (ZERO g.rect()!). */
function drawVBar(
  g: Stage,
  xL: number,
  xR: number,
  yBase: number,
  yTop: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.36,
    st = 2.0,
    a = 1,
    glow = 8,
    main = true,
  }: {fill2?: string; fillAlpha?: number; st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.008 || xR - xL < 1 || yBase - yTop < 1) return;
  g.poly(
    [
      [xL, yBase],
      [xL, yTop],
      [xR, yTop],
      [xR, yBase],
    ],
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main},
  );
  if (st > 0) {
    g.path(
      [
        [xL, yBase],
        [xL, yTop],
        [xR, yTop],
        [xR, yBase],
      ],
      color,
      st,
      clamp(a * 0.92),
      main,
      false,
      glow,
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
  drawRing(g, cx, cy, r, color, {st: 2.2, a: a * 0.92, glow});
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

/** Precision 3B1B horizontal caliper spanning [xLeft, xRight] at height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {jawH = 10, a = 1, t = 1, st = 2.4, glow = 8} = {},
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

/** Smooth circular arc path between angles [a0, a1]. */
function drawArcSegment(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  color: string,
  {st = 2.6, a = 1, glow = 8, steps = 48, dashed = false, main = false} = {},
): void {
  if (a <= 0.008 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const th = mix(a0, a1, i / steps);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Smooth hand-inked curve across an archival cotton-paper miniature. */
function drawInkCurve(
  g: Stage,
  pts: Point[],
  color: string,
  {st = 2.4, a = 1, t = 1, dashed = false} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01 || pts.length < 2) return;
  const endIdx = Math.max(1, Math.min(pts.length - 1, Math.floor((pts.length - 1) * u)));
  const sub = pts.slice(0, endIdx + 1);
  if (sub.length >= 2) {
    g.path(sub, color, st, a, false, dashed, 0);
  }
}

// ============================================================================
// 3. Unified Painter-Sorted 3D Quad Engine for cinema3d Stage #4 (s42)
// ============================================================================

type ArenaQuad3D = {
  pts: Point[];
  depth: number;
  fill: string;
  fill2?: string;
  line?: string;
  st: number;
  a: number;
  fillAlpha: number;
  main: boolean;
};

function normVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dotVec3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function pushQuad3D(
  cam: Cam3D,
  v0: Vec3,
  v1: Vec3,
  v2: Vec3,
  v3: Vec3,
  {
    fill,
    fill2,
    line,
    st = 1.0,
    a = 0.8,
    fillAlpha = 1,
    shadeStrength = 0.42,
    yMaxScreen = 845,
    main = true,
  }: {
    fill: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    shadeStrength?: number;
    yMaxScreen?: number;
    main?: boolean;
  },
  out: ArenaQuad3D[],
): void {
  if (a <= 0.008) return;
  const p0 = cam.project(v0);
  const p1 = cam.project(v1);
  const p2 = cam.project(v2);
  const p3 = cam.project(v3);
  if (!p0.visible || !p1.visible || !p2.visible || !p3.visible) return;
  if (p0.y > yMaxScreen || p1.y > yMaxScreen || p2.y > yMaxScreen || p3.y > yMaxScreen) return;
  const d1: Vec3 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
  const d2: Vec3 = [v3[0] - v1[0], v3[1] - v1[1], v3[2] - v1[2]];
  const n = normVec3(crossVec3(d1, d2));
  const lambert = Math.abs(dotVec3(n, cam.lightDir));
  const shade = 1 - shadeStrength + shadeStrength * lambert;
  out.push({
    pts: [
      [p0.x, p0.y],
      [p1.x, p1.y],
      [p2.x, p2.y],
      [p3.x, p3.y],
    ],
    depth: (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25,
    fill,
    fill2,
    line,
    st,
    a: clamp(a * shade),
    fillAlpha,
    main,
  });
}

/** Collect all 5 visible exterior faces of a 3D prism pillar [x0..x1, y0..y1, 0..zTop]. */
function collectPillar3D(
  cam: Cam3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  zTop: number,
  {
    fill = P.cyan as string,
    fill2 = P.blue as string,
    topColor = P.lightCyan as string,
    line = P.lightCyan as string,
    a = 0.86,
    st = 1.4,
    yMaxScreen = 845,
  } = {},
  out: ArenaQuad3D[],
): void {
  if (a <= 0.008 || zTop <= 1e-4) return;
  // Front face (y = y0)
  pushQuad3D(cam, [x0, y0, 0], [x1, y0, 0], [x1, y0, zTop], [x0, y0, zTop], {
    fill,
    fill2,
    line,
    st,
    a: a * 0.92,
    fillAlpha: 0.78,
    yMaxScreen,
  }, out);
  // Back face (y = y1)
  pushQuad3D(cam, [x0, y1, 0], [x1, y1, 0], [x1, y1, zTop], [x0, y1, zTop], {
    fill: fill2,
    line,
    st: st * 0.7,
    a: a * 0.56,
    fillAlpha: 0.58,
    yMaxScreen,
  }, out);
  // Left face (x = x0)
  pushQuad3D(cam, [x0, y0, 0], [x0, y1, 0], [x0, y1, zTop], [x0, y0, zTop], {
    fill: fill2,
    line,
    st: st * 0.85,
    a: a * 0.78,
    fillAlpha: 0.72,
    yMaxScreen,
  }, out);
  // Right face (x = x1)
  pushQuad3D(cam, [x1, y0, 0], [x1, y1, 0], [x1, y1, zTop], [x1, y0, zTop], {
    fill,
    fill2,
    line,
    st,
    a: a * 0.86,
    fillAlpha: 0.74,
    yMaxScreen,
  }, out);
  // Top crystalline cap (z = zTop)
  pushQuad3D(cam, [x0, y0, zTop], [x1, y0, zTop], [x1, y1, zTop], [x0, y1, zTop], {
    fill: topColor,
    line: P.white,
    st: st * 1.15,
    a: a * 0.96,
    fillAlpha: 0.88,
    shadeStrength: 0.22,
    yMaxScreen,
  }, out);
}

/** Collect a translucent 3D Gaussian bell ribbon across x in [xMin, xMax], y in [yMin, yMax]. */
function collectGaussianRibbon3D(
  cam: Cam3D,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  zFn: (x: number, y: number) => number,
  {
    nu = 36,
    nv = 8,
    color = P.coral as string,
    color2 = P.orange as string,
    wireColor = P.coral as string,
    a = 0.52,
    yMaxScreen = 845,
  } = {},
  out: ArenaQuad3D[],
): void {
  if (a <= 0.008) return;
  for (let i = 0; i < nu; i++) {
    const x0 = mix(xRange[0], xRange[1], i / nu);
    const x1 = mix(xRange[0], xRange[1], (i + 1) / nu);
    for (let j = 0; j < nv; j++) {
      const y0 = mix(yRange[0], yRange[1], j / nv);
      const y1 = mix(yRange[0], yRange[1], (j + 1) / nv);
      pushQuad3D(
        cam,
        [x0, y0, zFn(x0, y0)],
        [x1, y0, zFn(x1, y0)],
        [x1, y1, zFn(x1, y1)],
        [x0, y1, zFn(x0, y1)],
        {
          fill: color,
          fill2: color2,
          line: wireColor,
          st: 0.7,
          a,
          fillAlpha: 0.62,
          shadeStrength: 0.44,
          yMaxScreen,
        },
        out,
      );
    }
  }
}

// ============================================================================
// 4. Phase-Map Coordinate Transform for s46 (Two Binomial Regimes)
//    Power warp u = (n / 1200)^0.35, v = p^0.35 turns EVERY np = C curve into
//    a true exact hyperbola v = (C / 1200)^0.35 / u!
// ============================================================================

const S46_EXP = 0.35;
const S46_NMAX = 1200;
function s46U(n: number): number {
  return clamp(Math.pow(Math.max(0, n) / S46_NMAX, S46_EXP));
}
function s46V(p: number): number {
  return clamp(Math.pow(Math.max(0, p), S46_EXP));
}
function s46HyperbolaV(u: number, npConst: number): number {
  if (u <= 1e-4) return 1.5;
  return Math.pow(npConst / S46_NMAX, S46_EXP) / u;
}

// Deterministic arrival times on [0, 1] for s41 & s43 Poisson(1) realization showcase
const S41_ARRIVALS: readonly number[] = [0.22, 0.59, 0.84];

// ============================================================================
// 5. ACT 6 SCENES — s41_poisson_paradox_setup .. s48_l20_grand_constellation
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: The Closing Puzzle — Slicing a Rate-One Poisson Process
  // frames=3684 | speechFrames=3645 | all animations settle <= 3600 (84f calm hold!)
  // --------------------------------------------------------------------------
  s41_poisson_paradox_setup: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 3598 << 3624!)
    const tTimeline = onAt(b, 418, 84); // SEG 02: "Poisson[418] process over unit interval [0, 1]"
    const tLambda = onAt(b, 646, 66); // SEG 02: "rate[646] lambda[664] equal to one"
    const tTotalX = onAt(b, 817, 78); // SEG 03: "X[817] denote total arrivals"
    const tPois1 = onAt(b, 1210, 78); // SEG 04: "Poisson[1210] distribution with mean 1"
    const tChop4 = onAt(b, 1420, 66); // SEG 05: "chop[1420] unit interval into n disjoint sub-intervals"
    const tChop16 = onAt(b, 1511, 66); // SEG 05: "disjoint[1511] sub-intervals"
    const tChop64 = onAt(b, 1601, 72); // SEG 05: "length[1612] one over n"
    const tXi = onAt(b, 1742, 78); // SEG 06: "X[1742] sub i count arrivals inside i-th tiny sub-interval"
    const tSumEq = onAt(b, 2114, 96); // SEG 07: "X[2114] equals X_1 + X_2 + ... + X_n"
    const tChkHdr = onAt(b, 2554, 66); // SEG 08: "check[2554] every single condition of CLT"
    const tChk1 = onAt(b, 2860, 60); // SEG 09: "independent[2860]"
    const tChk1Yes = onAt(b, 2929, 54); // SEG 09: "yes[2929] disjoint intervals strictly independent"
    const tChk2 = onAt(b, 3224, 60); // SEG 10: "identically[3224] distributed"
    const tChk3 = onAt(b, 3299, 60); // SEG 10: "finite[3299] mean and variance"
    const tChk23Yes = onAt(b, 3412, 54); // SEG 10: "yes[3412]"
    const tXiPois = onAt(b, 3514, 66); // SEG 10: "Poisson[3514] with parameter 1/n" (settles 3580 << 3592!)

    // ---- Top Minimalist Header ----
    safeText(g, 'The Poisson-Process Paradox', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- TOP HERO FORMULA SLOT (y = 148): Poisson(1) Definition & Live Slice Counter ----
    if (tPois1 > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{X} \\sim \\mathrm{Poisson}(\\textcolor{${P.gold}}{1}) \\qquad (\\lambda = 1 \\text{ on } [0, 1])`,
        560,
        148,
        34,
        'formula',
        {color: P.white, a: clamp(tPois1 * 1.4), write: tPois1, glow: 12},
      );
    }

    // Smooth phaseSwap for live subdivision counter n = 4 -> 16 -> 64 (right top pocket, x = 1470, y = 148)
    const [n4Out, n16In] = phaseSwap(tChop16);
    const [n16Out, n64In] = phaseSwap(tChop64);
    if (tChop4 > 0.005 && n4Out > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{n = 4}\\;\\text{ slots} \\quad (\\Delta t = \\tfrac{1}{4})`, 1465, 148, 30, 'formula', {
        color: P.gloss,
        a: ease(tChop4) * n4Out,
        glow: 10,
      });
    }
    if (n16In > 0.008 && n16Out > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{n = 16}\\;\\text{ slots} \\quad (\\Delta t = \\tfrac{1}{16})`, 1465, 148, 30, 'formula', {
        color: P.gloss,
        a: n16In * n16Out,
        glow: 10,
      });
    }
    if (n64In > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{n = 64}\\;\\text{ micro-slots} \\quad (\\Delta t = \\tfrac{1}{n})`, 1465, 148, 30, 'formula', {
        color: P.gloss,
        a: n64In,
        glow: 12,
      });
    }

    // ---- CENTER HERO STAGE: GLOWING CYAN TIMELINE [0, 1] & GOLDEN RAZOR SUBDIVISIONS ----
    const xL = 176;
    const xR = 1744;
    const yBar = 326;
    const span = xR - xL;

    if (tTimeline > 0.005) {
      const uT = ease(tTimeline);
      const curR = mix(xL, xR, uT);

      // Luminous ambient cyan rail along [0, 1]
      g.line([xL, yBar, curR, yBar], P.cyan, 4.4, uT * 0.96, false, true, false, 14);
      // Crisp endposts at t = 0 and t = 1
      g.line([xL, yBar - 28, xL, yBar + 28], P.white, 3.2, uT, false, true, false, 8);
      if (uT > 0.85) {
        const aEnd = ease((uT - 0.85) / 0.15);
        g.line([xR, yBar - 28, xR, yBar + 28], P.white, 3.2, aEnd, false, true, false, 8);
        g.tex(`1`, xR, yBar + 54, 26, 'formula', {color: P.white, a: aEnd});
      }
      g.tex(`0`, xL, yBar + 54, 26, 'formula', {color: P.white, a: uT});

      // Rate lambda = 1 beacon & glowing Poisson arrival flashes along [0, 1]
      if (tLambda > 0.005) {
        const aLam = ease(tLambda);
        S41_ARRIVALS.forEach((uPos, idx) => {
          const pIn = ease(clamp(tLambda * 1.4 - idx * 0.14));
          if (pIn <= 0.008) return;
          const ax = xL + uPos * span;
          drawRing(g, ax, yBar, mix(24, 15, pIn), P.cyan, {st: 2.2, a: pIn * 0.72, glow: 12});
          drawGlowDot(g, ax, yBar, 7.2, P.lightCyan, {a: pIn, glow: 16});
          g.line([ax, yBar - 42, ax, yBar - 16], P.lightCyan, 2.0, pIn * 0.78, true, false, false, 8);
        });
        safeText(g, 'Poisson Arrivals', 960, yBar - 86, 22, 'gloss', {
          color: P.lightCyan,
          a: aLam * offAt(b, 1400, 48),
          weight: 700,
        });
      }

      // Golden razor subdivision ticks: smooth additive refinement n = 4 -> 16 -> 64!
      if (tChop4 > 0.005) {
        const u4 = ease(tChop4);
        for (let i = 1; i < 4; i++) {
          const sx = xL + (i / 4) * span;
          const halfH = 26 * u4;
          g.line([sx, yBar - halfH, sx, yBar + halfH], P.gold, 2.8, u4 * 0.94, false, true, false, 10);
        }
      }
      if (tChop16 > 0.005) {
        const u16 = ease(tChop16);
        for (let i = 1; i < 16; i++) {
          if (i % 4 === 0) continue;
          const sx = xL + (i / 16) * span;
          const halfH = 19 * u16;
          g.line([sx, yBar - halfH, sx, yBar + halfH], P.gold, 2.0, u16 * 0.82, false, false, false, 6);
        }
      }
      if (tChop64 > 0.005) {
        const u64 = ease(tChop64);
        for (let i = 1; i < 64; i++) {
          if (i % 4 === 0) continue;
          const sx = xL + (i / 64) * span;
          const halfH = 12 * u64;
          g.line([sx, yBar - halfH, sx, yBar + halfH], P.gold, 1.3, u64 * 0.64, false, false, false, 3);
        }
      }

      // Highlight the i-th micro-slot (slot index 14 of 64 -> near u = 0.22 arrival!) with caliper & X_i callout
      if (tXi > 0.005) {
        const uXi = ease(tXi);
        const sIdx = 14;
        const sx0 = xL + (sIdx / 64) * span;
        const sx1 = xL + ((sIdx + 1) / 64) * span;
        const sm = (sx0 + sx1) * 0.5;
        // Glowing golden highlight ribbon over slot i (pure g.poly!)
        g.poly(
          [
            [sx0, yBar - 22],
            [sx1, yBar - 22],
            [sx1, yBar + 22],
            [sx0, yBar + 22],
          ],
          {fill: P.gold, fillAlpha: 0.34 * uXi, line: P.gold, st: 2.2, a: uXi, glow: 14, main: true},
        );
        // Magnified slot indicator & callout cleanly ABOVE timeline (y = 228)
        drawCalloutArc(g, [sm + 128, yBar - 88], [sm + 4, yBar - 28], {
          bend: -0.22,
          color: P.gold,
          st: 2.3,
          a: uXi,
          t: tXi,
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.gold}}{X_i} \\;\\text{ in slot } i \\;\\bigl(\\text{length } \\tfrac{1}{n}\\bigr)`,
          sm + 312,
          yBar - 96,
          25,
          'formula',
          {color: P.white, a: clamp(tXi * 1.4), write: tXi, glow: 10},
        );
      }

      // Under-timeline curly brace spanning full [0, 1] -> Total arrivals X -> Sum equation!
      if (tTotalX > 0.005) {
        const uX = ease(tTotalX);
        drawBrace(g, xL + 4, xR - 4, yBar + 64, {
          dir: 'down',
          depth: 24,
          color: P.cyan,
          st: 2.4,
          a: uX * 0.9,
          glow: 10,
        });

        const [totOut, sumIn] = phaseSwap(tSumEq);
        if (totOut > 0.008) {
          g.tex(
            `\\textcolor{${P.cyan}}{X} = \\text{total arrivals in } [0, 1]`,
            960,
            458,
            34,
            'formula',
            {color: P.white, a: clamp(tTotalX * 1.4) * totOut, write: tTotalX, glow: 12},
          );
        }
        if (sumIn > 0.008) {
          g.tex(
            `\\textcolor{${P.cyan}}{X} = \\textcolor{${P.gold}}{X_1} + \\textcolor{${P.gold}}{X_2} + \\cdots + \\textcolor{${P.gold}}{X_n}`,
            960,
            462,
            42,
            'formula',
            {color: P.white, a: clamp(tSumEq * 1.4) * sumIn, write: tSumEq, glow: 14},
          );
        }
      }
    }

    // ---- BOTTOM CLT CHECKLIST STAGE (y = 550..842): THREE EMERALD CHECKMARKS ----
    if (tChkHdr > 0.005) {
      const aH = ease(tChkHdr);
      g.line([144, 548, 1776, 548], P.axis, 1.4, aH * 0.56, false, false, true);
      safeText(g, 'CLT Conditions Check', 960, 594, 26, 'anchor', {
        color: P.gold,
        a: aH,
        weight: 700,
      });
    }

    // Pillar 1 (Left, x = 365): Independent
    if (tChk1 > 0.005) {
      const a1 = ease(tChk1);
      const aY1 = ease(tChk1Yes);
      drawCheckMark(g, 232, 682, 22, P.green, {st: 3.4, a: aY1, glow: 12});
      safeText(g, 'Independent', 274, 672, 26, 'anchor', {
        color: P.white,
        a: a1,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Disjoint time slots', 274, 714, 21, 'gloss', {
        color: P.green,
        a: aY1 * 0.94,
        align: 'left',
      });
    }

    // Pillar 2 (Center, x = 960): Identically Distributed
    if (tChk2 > 0.005) {
      const a2 = ease(tChk2);
      const aY2 = ease(tChk23Yes);
      drawCheckMark(g, 766, 682, 22, P.green, {st: 3.4, a: aY2, glow: 12});
      safeText(g, 'Identically Distributed', 808, 672, 26, 'anchor', {
        color: P.white,
        a: a2,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Every slot length 1/n', 808, 714, 21, 'gloss', {
        color: P.green,
        a: aY2 * 0.94,
        align: 'left',
      });
    }

    // Pillar 3 (Right, x = 1525): Finite mu, sigma^2
    if (tChk3 > 0.005) {
      const a3 = ease(tChk3);
      const aY3 = ease(tChk23Yes);
      drawCheckMark(g, 1384, 682, 22, P.green, {st: 3.4, a: aY3, glow: 12});
      g.tex(`\\text{Finite } \\textcolor{${P.white}}{\\mu,\\; \\sigma^2}`, 1426, 672, 26, 'formula', {
        color: P.white,
        a: a3,
        align: 'left',
        glow: 6,
      });
      g.tex(`\\textcolor{${P.green}}{\\mu = \\sigma^2 = 1/n}`, 1426, 716, 22, 'formula', {
        a: aY3 * 0.94,
        align: 'left',
      });
    }

    // Closing Paradox Trap Lock (y = 816 << 885, SEG 10)
    if (tXiPois > 0.005) {
      g.tex(
        `\\text{Each } \\textcolor{${P.gold}}{X_i} \\sim \\mathrm{Poisson}\\!\\left(\\frac{1}{n}\\right) \\qquad\\Longrightarrow\\qquad \\text{All CLT boxes checked?}`,
        960,
        814,
        29,
        'formula',
        {color: P.white, a: clamp(tXiPois * 1.4), write: tXiPois, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s42: A Catastrophic Contradiction — cinema3d STAGE #4 (3D Paradox Arena!)
  // frames=3728 | speechFrames=3689 | Orbit settles f = 3200 << 3668 | all <= 3540!
  // --------------------------------------------------------------------------
  s42_poisson_vs_normal_clash: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 3540 << 3668!)
    const tArena = onAt(b, 326, 96); // SEG 02: "We wrote X as sum of n i.i.d." -> 3D stage & Poisson(1) pillars stand firm!
    const tN100 = onAt(b, 1038, 56); // SEG 03: "n[1038] equals one hundred"
    const tN10k = onAt(b, 1136, 56); // SEG 03: "ten[1136] thousand"
    const tN1M = onAt(b, 1200, 60); // SEG 03: "one[1200] million heading to infinity"
    const tPhantom = onAt(b, 1499, 108); // SEG 04-05: "as n -> inf, would seem to prove X must follow normal"
    const tClaim = onAt(b, 1697, 84); // SEG 05: "X[1697] must follow a normal distribution"
    const tLockPois = onAt(b, 2027, 84); // SEG 06-07: "three[2027] dimensional arena ... permanently Poisson(1)"
    const tP01 = onAt(b, 2412, 66); // SEG 08: "0.368[2412] at zero and one"
    const tP2 = onAt(b, 2565, 66); // SEG 08: "0.184[2565] at two"
    const tNegZero = onAt(b, 2696, 78); // SEG 08: "zero[2712] on every negative"
    const tClash = onAt(b, 2963, 84); // SEG 09: "X never flattens into symmetric continuous normal bell"
    const tCollapse = onAt(b, 3424, 96); // SEG 10: "broken[3424] in CLT argument or probability theory collapses" (settles 3520!)

    // Silky bounded 3D camera orbit settles 100% by f = 3200 (528f calm hold -> 60f shimmer = 0!)
    const tOrbit = onAt(b, 1020, 2180);

    // ---- Top Minimalist Header ----
    safeText(g, 'The 3D Paradox Arena  ·  Poisson(1) vs. Normal', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- LEFT/CENTER HERO: cinema3d STAGE #4 — Immovable Cyan Poisson(1) Pillars vs Phantom Coral Normal Bell ----
    if (tArena > 0.005) {
      const a3 = ease(tArena);
      const yaw = mix(-0.62, -0.34, ease(tOrbit));
      const pitch = mix(0.42, 0.31, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch,
        dist: 11.3,
        cx: 632,
        cy: 472,
        scale: 1080,
        target: [1.15, 0.95, 0.72],
        lightDir: [0.46, -0.62, 0.72],
      });

      // Floor grid covering x in [-2.6, 5.4] (clearly exposes x < 0 negative region!) and y in [-0.7, 2.55]
      drawGrid3D(g, cam, {
        xRange: [-2.6, 5.4],
        yRange: [-0.7, 2.55],
        z: 0,
        stepX: 1.0,
        stepY: 0.65,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.26,
        borderAlpha: a3 * 0.64,
        st: 1.1,
      });

      // Luminous coral forbidden floor zone over negative numbers x < 0 (SEG 08: "zero on every negative")
      if (tNegZero > 0.005) {
        const aNeg = ease(tNegZero);
        const negQuad: ArenaQuad3D[] = [];
        pushQuad3D(
          cam,
          [-2.6, -0.68, 0.01],
          [-0.36, -0.68, 0.01],
          [-0.36, 2.52, 0.01],
          [-2.6, 2.52, 0.01],
          {
            fill: P.coral,
            line: P.coral,
            st: 1.6,
            a: aNeg * 0.28,
            fillAlpha: 0.55,
            shadeStrength: 0.05,
            yMaxScreen: 845,
          },
          negQuad,
        );
        for (const q of negQuad) {
          g.poly(q.pts, {fill: q.fill, line: q.line, st: q.st, a: q.a, fillAlpha: q.fillAlpha, main: false});
        }
        // Highlighted x = 0 barrier rail separating negative half-space from k >= 0
        drawCurve3D(
          g,
          cam,
          [
            [-0.36, -0.7, 0.02],
            [-0.36, 2.55, 0.02],
          ],
          P.coral,
          {st: 2.8, a: aNeg * 0.92, dashed: true, glow: 10},
        );
      }

      // 3D Coordinate Axes anchored at (0, -0.7, 0)
      drawAxes3D(g, cam, {
        xRange: [-2.7, 5.6],
        yRange: [-0.7, 2.65],
        zRange: [0, 2.55],
        origin: [0, -0.7, 0],
        ticks: 5,
        color: P.gloss,
        a: a3 * 0.82,
        st: 2.0,
      });

      // Projected integer x-ticks on front rim (-2, -1, 0, 1, 2, 3, 4, 5)
      for (const k of [-2, -1, 0, 1, 2, 3, 4, 5]) {
        const pt = cam.project([k, -0.94, 0]);
        if (pt.visible && pt.y < 835) {
          const isNeg = k < 0;
          const [dimNegA, coralNegA] = isNeg ? crossfade(tNegZero) : [1, 0];
          if (dimNegA > 0.008) {
            safeText(g, String(k), pt.x, pt.y + 8, 20, 'number', {
              color: P.gloss,
              a: a3 * dimNegA * 0.88,
            });
          }
          if (coralNegA > 0.008) {
            safeText(g, String(k), pt.x, pt.y + 8, 20, 'number', {
              color: P.coral,
              a: a3 * coralNegA,
              weight: 700,
            });
          }
        }
      }

      // Axis end labels
      const pXEnd = cam.project([5.85, -0.7, 0]);
      const pZTop = cam.project([0, -0.7, 2.75]);
      if (pXEnd.visible && pXEnd.y < 840) {
        g.tex(`\\textcolor{${P.cyan}}{x}`, pXEnd.x, pXEnd.y + 4, 24, 'formula', {a: a3});
      }
      if (pZTop.visible) {
        g.tex(`\\textcolor{${P.gloss}}{p}`, pZTop.x - 16, pZTop.y - 10, 24, 'formula', {a: a3});
      }

      // Unified Painter-Sorted 3D Quads: Translucent Coral Phantom Bell + Immovable Cyan Poisson(1) Pillars!
      const quads: ArenaQuad3D[] = [];
      const zScale = 5.0; // P(0) = 0.368 -> height 1.84 units

      // Back Lane (y in [1.22, 2.38]): Translucent Coral Phantom Gaussian N(1, 1) stretching into x < 0!
      if (tPhantom > 0.005) {
        const uPh = ease(tPhantom);
        collectGaussianRibbon3D(
          cam,
          [-2.55, 5.25],
          [1.22, 2.38],
          (xv) => normalPdf(xv, 1, 1) * zScale * uPh,
          {
            nu: 38,
            nv: 7,
            color: P.coral,
            color2: P.orange,
            wireColor: P.coral,
            a: 0.52 * uPh,
            yMaxScreen: 845,
          },
          quads,
        );
      }

      // Front Lane (y in [-0.34, 0.56]): Immovable Discrete Cyan 3D Pillars of Poisson(1)!
      // NEVER budges by a single millimeter as n races 100 -> 10,000 -> 1,000,000 -> infinity!
      const pillarGlowBoost = ease(tLockPois);
      for (let k = 0; k <= 5; k++) {
        const h = POIS_1[k] * zScale * a3;
        collectPillar3D(
          cam,
          k - 0.32,
          k + 0.32,
          -0.34,
          0.56,
          h,
          {
            fill: P.cyan,
            fill2: P.blue,
            topColor: P.lightCyan,
            line: P.lightCyan,
            a: mix(0.84, 0.96, pillarGlowBoost) * a3,
            st: mix(1.2, 1.7, pillarGlowBoost),
            yMaxScreen: 845,
          },
          quads,
        );
      }

      // Single unified painter sort back-to-front!
      quads.sort((qa, qb) => qb.depth - qa.depth);
      for (const q of quads) {
        g.poly(q.pts, {
          fill: q.fill,
          fill2: q.fill2,
          line: q.line,
          st: q.st,
          a: q.a,
          fillAlpha: q.fillAlpha,
          main: q.main,
        });
      }

      // Crisp Glowing Front Crest Curve on Coral Phantom Gaussian Bell (SEG 04-05)
      if (tPhantom > 0.005) {
        const uPh = ease(tPhantom);
        const crestPts: Vec3[] = [];
        for (let i = 0; i <= 72; i++) {
          const xv = mix(-2.55, 5.25, i / 72);
          crestPts.push([xv, 1.22, normalPdf(xv, 1, 1) * zScale * uPh + 0.02]);
        }
        drawCurve3D(g, cam, crestPts, P.coral, {st: 3.6, a: uPh * 0.95, glow: 14, main: true});

        const pBellLbl = cam.project([3.2, 2.38, normalPdf(3.2, 1, 1) * zScale * uPh + 1.05]);
        if (pBellLbl.visible) {
          g.tex(`\\textcolor{${P.coral}}{\\text{Phantom } \\mathcal{N}(1, 1)}`, pBellLbl.x + 56, pBellLbl.y - 44, 25, 'formula', {
            a: uPh,
            glow: 12,
          });
        }
      }

      // Numeric Pillar Height Readouts Projected Cleanly Above k = 0, 1, 2 (SEG 08)
      if (tP01 > 0.005) {
        const a01 = ease(tP01);
        const p0 = cam.project([0, 0.11, POIS_1[0] * zScale + 0.22]);
        const p1 = cam.project([1, 0.11, POIS_1[1] * zScale + 0.22]);
        if (p0.visible) {
          drawGlowDot(g, p0.x, p0.y + 18, 4.5, P.gold, {a: a01, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{0.368}`, p0.x - 36, p0.y - 16, 23, 'formula', {a: a01, glow: 10});
        }
        if (p1.visible) {
          drawGlowDot(g, p1.x, p1.y + 18, 4.5, P.gold, {a: a01, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{0.368}`, p1.x + 24, p1.y - 24, 23, 'formula', {a: a01, glow: 10});
        }
      }
      if (tP2 > 0.005) {
        const a2 = ease(tP2);
        const p2 = cam.project([2, 0.11, POIS_1[2] * zScale + 0.24]);
        if (p2.visible) {
          drawGlowDot(g, p2.x, p2.y + 18, 4.5, P.gold, {a: a2, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{0.184}`, p2.x + 12, p2.y - 12, 23, 'formula', {a: a2, glow: 10});
        }
      }

      // Negative-Region Zero Probability Callout (SEG 08, positioned cleanly left of k=0 pillar!)
      if (tNegZero > 0.005) {
        const aNeg = ease(tNegZero);
        const pNeg = cam.project([-1.55, 0.12, 0.12]);
        if (pNeg.visible) {
          drawCalloutArc(g, [224, 344], [pNeg.x, pNeg.y - 6], {
            bend: 0.22,
            color: P.coral,
            st: 2.3,
            a: aNeg,
            t: tNegZero,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.coral}}{P(X < 0) = 0}`, 228, 304, 26, 'formula', {
            a: aNeg,
            glow: 12,
          });
        }
      }

      // Immovable Poisson(1) Arena Caption (y = 834 << 885!)
      safeText(g, 'Immovable Discrete Poisson(1) Pillars', 625, 834, 23, 'gloss', {
        color: P.cyan,
        a: a3 * 0.92,
        weight: 700,
      });
    }

    // ---- RIGHT DIAGNOSTIC PARADOX COLUMN (x = 1234..1856) ----
    const rx = 1545;
    g.line([1220, 126, 1220, 836], P.axis, 1.3, intro * 0.48, false, false, true);

    // Row 1 (y = 166): Racing Subdivision Counter (n = 100 -> 10,000 -> 1,000,000 -> inf)
    if (tArena > 0.005) {
      safeText(g, 'Subdivision Fineness', rx, 124, 21, 'gloss', {
        color: P.gold,
        a: ease(tArena) * 0.92,
        weight: 700,
      });
      const [nInitOut, n100In] = phaseSwap(tN100);
      const [n100Out, n10kIn] = phaseSwap(tN10k);
      const [n10kOut, n1MIn] = phaseSwap(tN1M);

      if (nInitOut > 0.008) {
        g.tex(`X = \\sum_{i=1}^{n} X_i \\;\\text{ (i.i.d.)}`, rx, 184, 30, 'formula', {
          color: P.white,
          a: ease(tArena) * nInitOut,
          glow: 8,
        });
      }
      if (n100In > 0.008 && n100Out > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{n = 100}`, rx, 184, 38, 'formula', {
          a: n100In * n100Out,
          glow: 12,
        });
      }
      if (n10kIn > 0.008 && n10kOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{n = 10{,}000}`, rx, 184, 38, 'formula', {
          a: n10kIn * n10kOut,
          glow: 14,
        });
      }
      if (n1MIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{n = 1{,}000{,}000 \\to \\infty}`, rx, 184, 33, 'formula', {
          a: n1MIn,
          glow: 14,
        });
      }
    }

    // Row 2 (y = 316): Naive CLT Claim
    if (tClaim > 0.005) {
      g.line([1270, 246, 1820, 246], P.axis, 1.3, ease(tClaim) * 0.55);
      safeText(g, 'Naive CLT Claim', rx, 282, 22, 'gloss', {
        color: P.coral,
        a: ease(tClaim),
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{X \\stackrel{?}{\\sim} \\mathcal{N}(1, 1)}`, rx, 344, 38, 'formula', {
        a: clamp(tClaim * 1.4),
        write: tClaim,
        glow: 12,
      });
    }

    // Row 3 (y = 482): Permanent Reality
    if (tLockPois > 0.005) {
      g.line([1270, 412, 1820, 412], P.axis, 1.3, ease(tLockPois) * 0.55);
      safeText(g, 'Permanent Reality', rx, 448, 22, 'gloss', {
        color: P.cyan,
        a: ease(tLockPois),
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\mathrm{Poisson}(1)}\\;\\text{ (fixed!)}`, rx, 510, 32, 'formula', {
        color: P.white,
        a: clamp(tLockPois * 1.4),
        write: tLockPois,
        glow: 12,
      });
    }

    // Row 4 (y = 648): Direct Contradiction
    if (tClash > 0.005) {
      const aCl = ease(tClash);
      g.line([1270, 576, 1820, 576], P.coral, 1.8, aCl * 0.72);
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathrm{Poisson}(1)} \\;\\textcolor{${P.coral}}{\\neq}\\; \\textcolor{${P.coral}}{\\mathcal{N}(1, 1)}`,
        rx,
        642,
        36,
        'formula',
        {a: clamp(tClash * 1.4), write: tClash, glow: 14},
      );
      safeText(g, 'Skewed & Discrete  vs.  Symmetric Bell', rx, 702, 20, 'gloss', {
        color: P.gloss,
        a: aCl * 0.92,
      });
    }

    // Row 5 (y = 796): Broken CLT Argument Alarm (SEG 10)
    if (tCollapse > 0.005) {
      const aCo = ease(tCollapse);
      drawCross(g, 1300, 796, 17, P.coral, {st: 3.4, a: aCo, glow: 12});
      safeText(g, 'Hidden Flaw in CLT Argument', 1338, 796, 24, 'anchor', {
        color: P.coral,
        a: aCo,
        align: 'left',
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s43: Question Hold #4 — Spot the Hidden Assumption That Saved Probability Theory
  // kind=question | frames=3542 | speechFrames=3542 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3527 (<= speechFrames - 15) -> 0 moving px across 180f hold!
  // - THREE COMPLETELY NEUTRAL, IDENTICAL P.gold option rings (ZERO boxes, ZERO spoilers!)
  // - Zone (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // - NO custom countdown circle (engine mounts 3.0s #FFD43B arc at (960, 843)).
  // --------------------------------------------------------------------------
  s43_poisson_paradox_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3527 <= 3542 - 15 -> 0 moving px across pre-hold + 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tBoard = onAt(bLock, 367, 78); // SEG 02: "Double check our evidence board"
    const tEv1 = onAt(bLock, 757, 66); // SEG 03: "X_1 through X_n genuinely independent"
    const tEv2 = onAt(bLock, 1184, 66); // SEG 04: "identical distributions, each Poisson(1/n)"
    const tEv3 = onAt(bLock, 1549, 66); // SEG 05: "finite mean 1/n and finite variance 1/n"
    const tContra = onAt(bLock, 1984, 72); // SEG 06: "Poisson(1) != Normal (completely false)"
    const tWatchN = onAt(bLock, 2374, 240); // SEG 07: "Watch how each micro-distribution X_i behaves as n climbs" (settles 2614!)
    const tAsk = onAt(bLock, 2723, 84); // SEG 08: "What hidden unstated assumption of CLT did this trick violate?"
    const tOpt1 = onAt(bLock, 3109, 44); // SEG 09: "independence[3109] fail" (settles 3153)
    const tOpt2 = onAt(bLock, 3208, 44); // SEG 09: "variance[3208] become infinite" (settles 3252)
    const tOpt3 = onAt(bLock, 3348, 48); // SEG 09: "distribution[3348] of each X_i change as n grew" (settles 3396 <= 3527!)

    // ---- Top Minimalist Header (clean neutral swap when question arrives) ----
    const [hdrOut, askHdrIn] = phaseSwap(tAsk);
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Paradox Evidence Board', 960, 52, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (askHdrIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Hidden CLT Assumption', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: askHdrIn,
        weight: 700,
      });
    }

    // ---- LEFT/CENTER EVIDENCE STAGE (x = 120..1180, y = 116..506): Chopped [0, 1] + Micro-Slot X_i Bars ----
    if (tBoard > 0.005) {
      const aBd = ease(tBoard);

      // Sum identity cleanly centered above timeline
      g.tex(
        `\\textcolor{${P.cyan}}{X} = \\textcolor{${P.gold}}{X_1} + \\textcolor{${P.gold}}{X_2} + \\cdots + \\textcolor{${P.gold}}{X_n} \\qquad\\text{on } [0, 1]`,
        635,
        136,
        30,
        'formula',
        {color: P.white, a: aBd, glow: 10},
      );

      // Finely subdivided cyan unit interval [0, 1] at y = 212
      const tx0 = 154;
      const tx1 = 1116;
      const ty = 212;
      g.line([tx0, ty, tx1, ty], P.cyan, 3.6, aBd, false, true, false, 12);
      g.line([tx0, ty - 18, tx0, ty + 18], P.white, 2.6, aBd);
      g.line([tx1, ty - 18, tx1, ty + 18], P.white, 2.6, aBd);
      const slots = 32;
      for (let i = 1; i < slots; i++) {
        const sx = mix(tx0, tx1, i / slots);
        g.line([sx, ty - 12, sx, ty + 12], P.gold, 1.4, aBd * 0.72);
      }
      g.tex(`0`, tx0, ty + 38, 22, 'formula', {color: P.gloss, a: aBd});
      g.tex(`1`, tx1, ty + 38, 22, 'formula', {color: P.gloss, a: aBd});
      g.tex(`\\textcolor{${P.gold}}{\\Delta t = \\tfrac{1}{n}}`, 635, ty + 38, 23, 'formula', {a: aBd});

      // Micro-slot distribution X_i ~ Poisson(1/n) bars directly below (y = 310..486)
      // Smoothly demonstrates n growing 4 -> 16 -> 64 during SEG 07, settling 100% by f = 2614 << 3527!
      const axMicro = createAxes2D({
        x0: 230,
        x1: 1020,
        y0: 472,
        y1: 316,
        xRange: [-0.5, 3.5],
        yRange: [0, 1.08],
      });
      drawCleanAxes(g, axMicro, {
        a: aBd * 0.9,
        xTicks: [0, 1, 2, 3],
        yTicks: [0, 0.5, 1],
        yFmt: (v) => (v === 0 ? '0' : v === 1 ? '1.0' : '0.5'),
        showY: true,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
        yTipExtra: 18,
      });

      const nEff = Math.pow(4, mix(1, 3, ease(tWatchN))); // smooth 4 -> 64
      const lam = 1 / nEff;
      for (let k = 0; k <= 3; k++) {
        const pk = poissonPmf(k, lam);
        const xC = axMicro.px(k);
        const yT = axMicro.py(pk);
        drawVBar(g, xC - 34, xC + 34, axMicro.y0, yT, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.42,
          st: 2.2,
          a: aBd,
          glow: 8,
        });
      }
      g.tex(`\\textcolor{${P.cyan}}{X_i \\sim \\mathrm{Poisson}\\!\\left(\\tfrac{1}{n}\\right)}`, 796, 336, 26, 'formula', {
        a: aBd,
        glow: 10,
      });
    }

    // ---- RIGHT EVIDENCE CHECKLIST + CORAL CONTRADICTION (x = 1236..1830, y = 132..498) ----
    if (tBoard > 0.005) {
      g.line([1218, 122, 1218, 496], P.axis, 1.3, ease(tBoard) * 0.52, false, false, true);
    }

    if (tEv1 > 0.005) {
      const a1 = ease(tEv1);
      drawCheckMark(g, 1278, 168, 19, P.green, {st: 3.0, a: a1, glow: 10});
      safeText(g, 'Independent', 1316, 168, 25, 'anchor', {color: P.white, a: a1, align: 'left', weight: 700});
    }
    if (tEv2 > 0.005) {
      const a2 = ease(tEv2);
      drawCheckMark(g, 1278, 248, 19, P.green, {st: 3.0, a: a2, glow: 10});
      safeText(g, 'Identically Distributed', 1316, 248, 25, 'anchor', {
        color: P.white,
        a: a2,
        align: 'left',
        weight: 700,
      });
    }
    if (tEv3 > 0.005) {
      const a3 = ease(tEv3);
      drawCheckMark(g, 1278, 328, 19, P.green, {st: 3.0, a: a3, glow: 10});
      g.tex(`\\text{Finite } \\mu = \\tfrac{1}{n},\\; \\sigma^2 = \\tfrac{1}{n}`, 1316, 328, 25, 'formula', {
        color: P.white,
        a: a3,
        align: 'left',
        glow: 6,
      });
    }
    if (tContra > 0.005) {
      const aCo = ease(tContra);
      g.line([1256, 386, 1812, 386], P.coral, 1.6, aCo * 0.72);
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathrm{Poisson}(1)} \\;\\textcolor{${P.coral}}{\\neq}\\; \\textcolor{${P.coral}}{\\mathcal{N}}`,
        1534,
        444,
        36,
        'formula',
        {a: clamp(tContra * 1.4), write: tContra, glow: 14},
      );
    }

    // ---- QUESTION PROMPT (y = 566, strictly clear of evidence & options & timer zone!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\text{Which hidden CLT assumption did this subdivision trick violate?}`,
        960,
        566,
        30,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 10},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, IDENTICAL P.gold OPTION RINGS (y = 644 / 702 << 760!) ----
    // Lowest bottom edge: 702 + 16 = 718 << 760 -> (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
    const drawNeutralOption = (cx: number, letter: string, label: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 644, 23, P.gold, {st: 2.8, a: alpha, glow: 8});
      safeText(g, letter, cx, 644, 23, 'anchor', {color: P.gold, a: alpha, weight: 700});
      safeText(g, label, cx, 702, 24, 'anchor', {color: P.white, a: alpha, weight: 700});
    };
    drawNeutralOption(420, 'A', 'Independence broke', tOpt1);
    drawNeutralOption(960, 'B', 'Infinite variance', tOpt2);
    drawNeutralOption(1500, 'C', 'Dist. changes with n', tOpt3);
  },

  // --------------------------------------------------------------------------
  // s44: The Fixed-Distribution Law Rescues the CLT
  // frames=3259 | speechFrames=3220 | all animations settle <= 3165 (94f calm hold!)
  // ZERO-SPOILER RULE:
  // - f = 0..213: ALL 3 option rings render 100% IDENTICAL neutral P.white + neutral header!
  // - Exact spoken answer onset f = 214 ("changed[214] distribution"): smooth mix + crossfade -> P.gold!
  // --------------------------------------------------------------------------
  s44_fixed_distribution_resolution: (g, b) => {
    const intro = b.intro(0.45);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 3155 << 3199!)
    const tWin = onAt(b, 214, 72); // SEG 01: exact onset "changed[214] distribution[248]"
    const tFinePrint = onAt(b, 474, 60); // SEG 02: "fine[474] print of CLT"
    const tValid = onAt(b, 733, 84); // SEG 03: "fix[733] one single probability distribution ... freeze it"
    const tStamp = onAt(b, 1243, 180); // SEG 04: "add[1252] more independent copies drawn from it"
    const tTrick = onAt(b, 1451, 84); // SEG 05: "sleight[1451] of hand Tsitsiklis played"
    const tShrink16 = onAt(b, 1660, 120); // SEG 06: "Whenever n[1660] doubled" -> morph n = 4 -> 16
    const tShrink64 = onAt(b, 1964, 156); // SEG 07: "swapped every X_i[1964] for brand new thinner variable 1/n" -> morph 16 -> 64
    const tTriSwap = onAt(b, 2351, 72); // SEG 08: "moving[2351] scheme is a triangular[2418] array"
    const tTriEq = onAt(b, 2418, 84); // SEG 08: triangular array formula
    const tSaved = onAt(b, 2813, 84); // SEG 09: "lucky[2833] the CLT does not apply here"
    const tSavedGold = onAt(b, 3055, 84); // SEG 10: "contradiction[3055] ... probability theory" (settles 3139!)

    // ---- Top Minimalist Header (100% NEUTRAL P.white for f = 0..213, smooth crossfade -> P.gold!) ----
    const [hdrWhiteA, hdrGoldA] = crossfade(tWin);
    if (intro > 0.005 && hdrWhiteA > 0.005) {
      safeText(g, 'Resolution  ·  The Hidden CLT Assumption', 960, 52, 33, 'anchor', {
        color: P.white,
        a: intro * hdrWhiteA,
        weight: 700,
      });
    }
    if (intro > 0.005 && hdrGoldA > 0.005) {
      safeText(g, 'Resolution  ·  The Hidden CLT Assumption', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrGoldA,
        weight: 700,
      });
    }

    // ---- TOP STAGE (y = 114..260): phaseSwap 3 Option Rings -> Triangular Array Verdict ----
    const [optsOut, triIn] = phaseSwap(tTriSwap);

    // Phase 1 (f = 0..2382): ZERO-SPOILER OPTION RESOLUTION
    if (intro > 0.004 && optsOut > 0.004) {
      const aO = intro * optsOut;
      const uWin = ease(tWin);
      const [winWhiteA, winGoldA] = crossfade(tWin);
      const dimSide = mix(1.0, 0.32, uWin);

      // Option A: Independence broke — 100% IDENTICAL neutral P.white for f = 0..213, then dims & crossed out!
      drawRing(g, 420, 146, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'A', 420, 146, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, 'Independence broke', 420, 204, 24, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 420, 146, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }

      // Option B: Infinite variance — 100% IDENTICAL neutral P.white for f = 0..213, then dims & crossed out!
      drawRing(g, 960, 146, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'B', 960, 146, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, 'Infinite variance', 960, 204, 24, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 960, 146, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }

      // Option C: Dist. changes with n — 100% IDENTICAL neutral P.white for f = 0..213, then smooth mix + crossfade -> P.gold!
      const rWin = mix(22, 28, uWin);
      const stWin = mix(2.4, 3.6, uWin);
      const glowWin = mix(4, 16, uWin);

      if (winWhiteA > 0.005) {
        drawRing(g, 1500, 146, rWin, P.white, {st: stWin, a: aO * winWhiteA, glow: glowWin});
        safeText(g, 'C', 1500, 146, 23, 'anchor', {color: P.white, a: aO * winWhiteA, weight: 700});
        safeText(g, 'Dist. changes with n', 1500, 204, 24, 'anchor', {color: P.white, a: aO * winWhiteA, weight: 700});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 1500, 146, rWin, P.gold, {st: stWin, a: aO * winGoldA, glow: glowWin});
        safeText(g, 'C', 1500, 146, 23, 'anchor', {color: P.gold, a: aO * winGoldA, weight: 700});
        safeText(g, 'Dist. changes with n', 1500, 204, 24, 'anchor', {color: P.gold, a: aO * winGoldA, weight: 700});
      }
      if (tWin > 0.005) {
        drawCheckMark(g, 1564, 146, 17, P.green, {st: 3.2, a: aO * tWin, glow: 12});
      }
      if (tFinePrint > 0.005) {
        safeText(g, 'Moving Target Violates CLT', 1500, 246, 21, 'gloss', {
          color: P.gold,
          a: aO * ease(tFinePrint),
          weight: 700,
        });
      }
    }

    // Phase 2 (f = 2392..3259): Triangular Array Formal Distinction (y = 148 & y = 224)
    if (triIn > 0.004 && tTriEq > 0.005) {
      safeText(g, 'Triangular Array  ·  Outside Standard i.i.d. CLT', 960, 134, 24, 'anchor', {
        color: P.coral,
        a: triIn * ease(tTriEq),
        weight: 700,
      });
      g.tex(
        `S_n = \\sum_{i=1}^{n} \\textcolor{${P.coral}}{X_{n,i}}, \\qquad \\textcolor{${P.coral}}{X_{n,i}} \\sim \\mathrm{Poisson}\\!\\left(\\frac{1}{n}\\right) \\;\\text{ shifts at every } n`,
        960,
        204,
        32,
        'formula',
        {color: P.white, a: clamp(tTriEq * 1.4) * triIn, write: tTriEq, glow: 12},
      );
    }

    // ---- SPLIT COMPARISON ARENA (y = 282..786, hairline spine at x = 960) ----
    if (tValid > 0.005) {
      const aV = ease(tValid);
      g.line([112, 276, 1808, 276], P.axis, 1.3, aV * 0.5, false, false, true);
      g.line([960, 294, 960, 782], P.axis, 1.4, aV * 0.54, false, false, true);

      // =====================================================================
      // LEFT HALF (x = 120..908): VALID CLT — Frozen Cyan Template Stamped Identically
      // =====================================================================
      safeText(g, 'Valid CLT  ·  Frozen Template', 524, 314, 26, 'anchor', {
        color: P.green,
        a: aV,
        weight: 700,
      });

      // Helper to render one skewed frozen master distribution shape inside [x0..x1, yBase..yTop]
      const drawFrozenTemplate = (
        x0: number,
        x1: number,
        yBase: number,
        hMax: number,
        alpha: number,
        st = 2.4,
      ) => {
        if (alpha <= 0.008) return;
        const pts: Point[] = [[x0, yBase]];
        const topPts: Point[] = [];
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          // Distinct asymmetric skewed shape (clearly non-normal, stays 100% identical across copies!)
          const val = Math.pow(u, 0.7) * Math.exp(-3.1 * u) * 3.95;
          const pt: Point = [mix(x0, x1, u), yBase - clamp(val) * hMax];
          pts.push(pt);
          topPts.push(pt);
        }
        pts.push([x1, yBase]);
        g.poly(pts, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.28, a: alpha, st: 0, main: false});
        g.path(topPts, P.cyan, st, alpha * 0.96, true, false, 8);
        g.line([x0, yBase, x1, yBase], P.gloss, 1.4, alpha * 0.72);
      };

      // Step 1: Master Frozen Distribution Template (y = 358..470)
      drawFrozenTemplate(288, 636, 466, 102, aV, 3.2);
      drawCaliper(g, 288, 636, 488, P.gold, {jawH: 8, a: aV * 0.9, t: tValid, st: 2.2, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\text{Fixed } F}\\;\\bigl(\\mu,\\,\\sigma^2 \\text{ locked}\\bigr)`, 768, 412, 23, 'formula', {
        color: P.white,
        a: aV,
        glow: 8,
      });

      // Step 2: Identical Stamped Copies Adding Up -> Emerald Normal Bell (SEG 04)
      if (tStamp > 0.005) {
        const uSt = ease(tStamp);
        const copyXs = [152, 286, 420, 554];
        copyXs.forEach((cx0, idx) => {
          const cA = ease(clamp(uSt * 1.45 - idx * 0.14));
          if (cA <= 0.008) return;
          drawFrozenTemplate(cx0, cx0 + 104, 626, 62, cA, 2.2);
          g.tex(`\\textcolor{${P.cyan}}{X_${idx + 1}}`, cx0 + 52, 650, 21, 'formula', {a: cA});
          if (idx < copyXs.length - 1) {
            g.tex(`+`, cx0 + 118, 598, 24, 'formula', {color: P.gold, a: cA * 0.9});
          }
        });

        // Arrow & Resulting Emerald Bell N(0, 1) on right pocket of left stage (x = 708..904)
        const aBell = ease(clamp((uSt - 0.35) / 0.65));
        if (aBell > 0.008) {
          g.line([674, 596, mix(674, 718, aBell), 596], P.green, 2.8, aBell, true, true, false, 10);
          const axRes = createAxes2D({
            x0: 730,
            x1: 916,
            y0: 626,
            y1: 534,
            xRange: [-3, 3],
            yRange: [0, 0.44],
          });
          drawShadedUnder(g, axRes, (x) => normalPdf(x, 0, 1), -2.9, 2.9, P.green, {
            fillAlpha: 0.34,
            a: aBell,
            lineColor: P.green,
            st: 3.0,
            glow: 10,
            steps: 44,
          });
          g.line([axRes.x0, axRes.y0, axRes.x1, axRes.y0], P.gloss, 1.4, aBell * 0.8);
          g.tex(`\\textcolor{${P.green}}{\\mathcal{N}}`, 823, 652, 24, 'formula', {a: aBell, glow: 10});
        }

        g.tex(
          `\\text{Same } \\textcolor{${P.cyan}}{F}\\text{ stamped } n\\text{ times} \\implies \\textcolor{${P.green}}{\\text{CLT holds}}`,
          524,
          736,
          25,
          'formula',
          {color: P.white, a: ease(clamp((uSt - 0.45) / 0.55)), glow: 10},
        );
      }
    }

    // =====================================================================
    // RIGHT HALF (x = 1012..1812): POISSON TRICK — Shrinking Coral Pulse Poisson(1/n)
    // =====================================================================
    if (tTrick > 0.005) {
      const aTr = ease(tTrick);
      safeText(g, 'Poisson Trick  ·  Shrinking Pulse', 1408, 314, 26, 'anchor', {
        color: P.coral,
        a: aTr,
        weight: 700,
      });

      // Live morphing Poisson(1/n) axes (n = 4 -> 16 -> 64) showing P(0)->1 and P(1)->0!
      const nMorph = Math.pow(4, 1 + ease(tShrink16) + ease(tShrink64));
      const lam = 1 / nMorph;

      const axTrick = createAxes2D({
        x0: 1066,
        x1: 1756,
        y0: 626,
        y1: 382,
        xRange: [-0.5, 3.5],
        yRange: [0, 1.1],
      });
      drawCleanAxes(g, axTrick, {
        a: aTr * 0.9,
        xTicks: [0, 1, 2, 3],
        yTicks: [0, 0.5, 1],
        yFmt: (v) => (v === 0 ? '0' : v === 1 ? '1.0' : '0.5'),
        showY: true,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
        yTipExtra: 18,
      });

      // Draw Poisson(1/n) bars in glowing coral, shrinking into a razor-thin spike at k = 0!
      for (let k = 0; k <= 3; k++) {
        const pk = poissonPmf(k, lam);
        const xc = axTrick.px(k);
        const yT = axTrick.py(pk);
        drawVBar(g, xc - 34, xc + 34, axTrick.y0, yT, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.44,
          st: 2.4,
          a: aTr,
          glow: 10,
        });
      }

      // Live n & parameter readout via clean phaseSwap (4 -> 16 -> 64)
      const [p4Out, p16In] = phaseSwap(tShrink16);
      const [p16Out, p64In] = phaseSwap(tShrink64);
      if (p4Out > 0.008) {
        g.tex(`n = 4:\\;\\; \\textcolor{${P.coral}}{X_i \\sim \\mathrm{Poisson}(1/4)}`, 1515, 424, 24, 'formula', {
          color: P.white,
          a: aTr * p4Out,
          glow: 8,
        });
      }
      if (p16In > 0.008 && p16Out > 0.008) {
        g.tex(`n = 16:\\;\\; \\textcolor{${P.coral}}{X_i \\sim \\mathrm{Poisson}(1/16)}`, 1515, 424, 24, 'formula', {
          color: P.white,
          a: p16In * p16Out,
          glow: 10,
        });
      }
      if (p64In > 0.008) {
        g.tex(`n = 64:\\;\\; \\textcolor{${P.coral}}{X_i \\sim \\mathrm{Poisson}(1/64)}`, 1515, 424, 24, 'formula', {
          color: P.white,
          a: p64In,
          glow: 12,
        });
      }

      // Mean & variance shrinking note
      if (tShrink64 > 0.005) {
        const aSh = ease(tShrink64);
        g.tex(
          `\\mu_n = \\sigma_n^2 = \\textcolor{${P.coral}}{\\frac{1}{n} \\downarrow 0} \\implies \\textcolor{${P.coral}}{\\text{No fixed } F}`,
          1408,
          736,
          25,
          'formula',
          {color: P.white, a: aSh, glow: 10},
        );
      }
    }

    // ---- BOTTOM CALM VERDICT BAR (y = 834 << 885, SEG 09-10, strict phaseSwap!) ----
    if (tSaved > 0.005) {
      const aSv = ease(tSaved);
      const [grnA, goldA] = phaseSwap(tSavedGold);
      if (grnA > 0.008) {
        drawCheckMark(g, 636, 834, 16, P.green, {st: 3.0, a: aSv * grnA, glow: 10});
        safeText(g, 'CLT Does Not Apply Here  ·  No Contradiction', 980, 834, 25, 'anchor', {
          color: P.green,
          a: aSv * grnA,
          weight: 700,
        });
      }
      if (goldA > 0.008) {
        drawCheckMark(g, 636, 834, 16, P.gold, {st: 3.0, a: aSv * goldA, glow: 14});
        safeText(g, 'Fixed-Distribution Law Saves Probability Theory', 980, 834, 25, 'anchor', {
          color: P.gold,
          a: aSv * goldA,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s45: Diagnostic Field Guide — When CLT Works Versus When It Fails
  // frames=3923 | speechFrames=3884 | all animations settle <= 3550 (373f calm hold!)
  // Hairline spine at x = 960, ZERO g.rect() boxes!
  // --------------------------------------------------------------------------
  s45_when_clt_works_vs_fails: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 3545 << 3863!)
    const tLeftHdr = onAt(b, 464, 66); // SEG 02: "green[464] side, four pillars"
    const tW1 = onAt(b, 776, 72); // SEG 03: "First[776] distribution of each X_i stays fixed"
    const tW2 = onAt(b, 1105, 72); // SEG 04: "Second[1105] finite mean mu and positive finite variance"
    const tW3 = onAt(b, 1542, 72); // SEG 05: "Third[1542] independent or weakly dependent"
    const tW4 = onAt(b, 1874, 72); // SEG 06: "Fourth[1874] sample size n >= 20-30"
    const tRightHdr = onAt(b, 2357, 66); // SEG 07: "three[2357] classic red failure modes"
    const tF1 = onAt(b, 2657, 78); // SEG 08: "Failure[2657] One: moving distribution Poisson(1/n)"
    const tF2 = onAt(b, 2980, 78); // SEG 09: "Failure[2980] Two: infinite variance / heavy tails (Cauchy)"
    const tF3 = onAt(b, 3461, 84); // SEG 10: "Failure[3461] Three: strong persistent dependence" (settles 3545!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Diagnostic Field Guide  ·  When CLT Works vs. Fails', 960, 52, 34, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // Center Vertical Hairline Spine (x = 960, ZERO boxes!)
    g.line([960, 114, 960, 844], P.axis, 1.5, intro * 0.56, false, false, true);

    // =========================================================================
    // LEFT COLUMN (x = 96..920): CLT WORKS · EMERALD (4 Pillars)
    // =========================================================================
    if (tLeftHdr > 0.005) {
      const aL = ease(tLeftHdr);
      safeText(g, 'CLT Works', 518, 130, 30, 'anchor', {
        color: P.green,
        a: aL,
        weight: 700,
      });
      g.line([132, 166, 904, 166], P.green, 2.0, aL * 0.72, false, false, false, 8);
    }

    // Pillar 1 (y = 242): Fixed Distribution Across n
    if (tW1 > 0.005) {
      const u = ease(tW1);
      // Living geometric emblem: frozen cyan mini-curve locked by golden caliper
      const pts: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const s = i / 24;
        const val = Math.pow(s, 0.7) * Math.exp(-3.0 * s) * 3.8;
        pts.push([mix(118, 224, s), 264 - clamp(val) * 52]);
      }
      g.path(pts, P.cyan, 2.6, u, true, false, 8);
      g.line([118, 264, 224, 264], P.gloss, 1.4, u * 0.75);
      drawCaliper(g, 122, 220, 282, P.gold, {jawH: 6, a: u * 0.9, t: tW1, st: 1.8, glow: 6});

      drawCheckMark(g, 274, 244, 18, P.green, {st: 3.0, a: u, glow: 10});
      safeText(g, 'Fixed Distribution Across n', 316, 224, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{X_i \\sim F_{\\text{fixed}}} \\;\\text{ (unchanged as } n \\to \\infty\\text{)}`, 316, 266, 23, 'formula', {
        color: P.gloss,
        a: clamp(tW1 * 1.4),
        write: tW1,
        align: 'left',
      });
    }

    // Pillar 2 (y = 406): Finite Mean & Positive Finite Variance
    if (tW2 > 0.005) {
      const u = ease(tW2);
      g.line([132, 326, 904, 326], P.axis, 1.0, u * 0.36);
      // Living geometric emblem: balanced golden fulcrum & variance spread bar
      g.line([118, 412, 224, 412], P.cyan, 2.4, u * 0.9, false, false, false, 6);
      g.poly(
        [
          [171, 412],
          [158, 430],
          [184, 430],
        ],
        {fill: P.gold, fillAlpha: 0.45, line: P.gold, st: 1.8, a: u, glow: 8, main: false},
      );
      drawCaliper(g, 134, 208, 386, P.green, {jawH: 7, a: u, t: tW2, st: 2.0, glow: 6});

      drawCheckMark(g, 274, 404, 18, P.green, {st: 3.0, a: u, glow: 10});
      safeText(g, 'Finite Mean & Variance', 316, 384, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`|\\textcolor{${P.gold}}{\\mu}| < \\infty, \\qquad 0 < \\textcolor{${P.green}}{\\sigma^2} < \\infty`, 316, 428, 24, 'formula', {
        color: P.white,
        a: clamp(tW2 * 1.4),
        write: tW2,
        align: 'left',
      });
    }

    // Pillar 3 (y = 566): Independent (or Weakly Dependent) Summands
    if (tW3 > 0.005) {
      const u = ease(tW3);
      g.line([132, 486, 904, 486], P.axis, 1.0, u * 0.36);
      // Living geometric emblem: three cleanly separated glowing cyan orbs (zero rigid chains)
      for (const ox of [132, 171, 210]) {
        drawRing(g, ox, 566, 13, P.cyan, {st: 2.2, a: u, glow: 8});
        drawGlowDot(g, ox, 566, 4.0, P.white, {a: u * 0.85, glow: 6});
      }

      drawCheckMark(g, 274, 566, 18, P.green, {st: 3.0, a: u, glow: 10});
      safeText(g, 'Independent Summands', 316, 546, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{X_1, X_2, \\dots, X_n}\\;\\text{ i.i.d. (or weakly dep.)}`, 316, 590, 23, 'formula', {
        color: P.gloss,
        a: clamp(tW3 * 1.4),
        write: tW3,
        align: 'left',
      });
    }

    // Pillar 4 (y = 728): Moderate / Large n >= 20-30
    if (tW4 > 0.005) {
      const u = ease(tW4);
      g.line([132, 646, 904, 646], P.axis, 1.0, u * 0.36);
      // Living geometric emblem: radiant emerald standard normal bell
      const axMini = createAxes2D({x0: 118, x1: 224, y0: 752, y1: 694, xRange: [-3, 3], yRange: [0, 0.44]});
      drawShadedUnder(g, axMini, (x) => normalPdf(x, 0, 1), -2.9, 2.9, P.green, {
        fillAlpha: 0.34,
        a: u,
        lineColor: P.green,
        st: 2.6,
        glow: 10,
        steps: 36,
      });
      g.line([118, 752, 224, 752], P.gloss, 1.4, u * 0.75);

      drawCheckMark(g, 274, 728, 18, P.green, {st: 3.0, a: u, glow: 10});
      safeText(g, 'Sufficient Sample Size', 316, 708, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{n \\gtrsim 20\\text{–}30} \\;\\text{ (washes out skewness)}`, 316, 752, 24, 'formula', {
        color: P.gloss,
        a: clamp(tW4 * 1.4),
        write: tW4,
        align: 'left',
      });
    }

    // =========================================================================
    // RIGHT COLUMN (x = 1000..1828): CLT FAILS · CORAL (3 Classic Failure Modes)
    // =========================================================================
    if (tRightHdr > 0.005) {
      const aR = ease(tRightHdr);
      safeText(g, 'CLT Fails', 1412, 130, 30, 'anchor', {
        color: P.coral,
        a: aR,
        weight: 700,
      });
      g.line([1016, 166, 1796, 166], P.coral, 2.0, aR * 0.76, false, false, false, 8);
    }

    // Failure Mode 1 (y = 278): Distribution Changes with n (Poisson(1/n))
    if (tF1 > 0.005) {
      const u = ease(tF1);
      // Living geometric emblem: three shrinking coral slivers cascading rightward
      const slX = [1024, 1068, 1112];
      const slW = [28, 18, 10];
      const slH = [38, 56, 74];
      slX.forEach((sx, idx) => {
        drawVBar(g, sx, sx + slW[idx], 314, 314 - slH[idx], P.coral, {
          fill2: P.orange,
          fillAlpha: 0.42,
          st: 1.8,
          a: u * (0.55 + idx * 0.22),
          glow: 8,
        });
      });
      g.line([1018, 314, 1136, 314], P.gloss, 1.4, u * 0.72);

      drawCross(g, 1184, 276, 17, P.coral, {st: 3.2, a: u, glow: 10});
      safeText(g, '1. Distribution Changes with n', 1222, 250, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{X_{n,i} \\sim \\mathrm{Poisson}(1/n)} \\;\\text{ (triangular array)}`, 1222, 298, 23, 'formula', {
        color: P.gloss,
        a: clamp(tF1 * 1.4),
        write: tF1,
        align: 'left',
      });
    }

    // Failure Mode 2 (y = 496): Infinite Variance / Heavy Tails (Cauchy / Shocks)
    if (tF2 > 0.005) {
      const u = ease(tF2);
      g.line([1016, 384, 1796, 384], P.axis, 1.0, u * 0.36);
      // Living geometric emblem: flaring coral Cauchy heavy-tail wings dwarfing faint green bell
      const axCauchy = createAxes2D({x0: 1018, x1: 1136, y0: 530, y1: 454, xRange: [-4, 4], yRange: [0, 0.45]});
      drawCurve2D(g, axCauchy, (x) => normalPdf(x, 0, 1), {
        color: P.green,
        st: 1.6,
        a: u * 0.52,
        dashed: true,
        glow: 0,
        steps: 44,
      });
      drawShadedUnder(g, axCauchy, (x) => 1 / (Math.PI * (1 + x * x * 0.42)), -3.9, 3.9, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.34,
        a: u,
        lineColor: P.coral,
        st: 2.6,
        glow: 10,
        steps: 48,
      });
      g.line([1018, 530, 1136, 530], P.gloss, 1.4, u * 0.72);

      drawCross(g, 1184, 494, 17, P.coral, {st: 3.2, a: u, glow: 10});
      safeText(g, '2. Infinite Variance & Heavy Tails', 1222, 468, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{\\sigma^2 = \\infty} \\;\\text{ (Cauchy / market shocks)}`, 1222, 516, 23, 'formula', {
        color: P.gloss,
        a: clamp(tF2 * 1.4),
        write: tF2,
        align: 'left',
      });
    }

    // Failure Mode 3 (y = 714): Strong Persistent Dependence (X_1 = ... = X_n)
    if (tF3 > 0.005) {
      const u = ease(tF3);
      g.line([1016, 602, 1796, 602], P.axis, 1.0, u * 0.36);
      // Living geometric emblem: rigidly chained twin spikes at 0 and n (never averages to a bell!)
      drawVBar(g, 1028, 1054, 748, 676, P.coral, {fillAlpha: 0.46, st: 2.0, a: u, glow: 10});
      drawVBar(g, 1100, 1126, 748, 676, P.coral, {fillAlpha: 0.46, st: 2.0, a: u, glow: 10});
      g.line([1054, 712, 1100, 712], P.gold, 2.8, u * 0.9, false, false, false, 8);
      g.line([1018, 748, 1136, 748], P.gloss, 1.4, u * 0.72);

      drawCross(g, 1184, 712, 17, P.coral, {st: 3.2, a: u, glow: 10});
      safeText(g, '3. Strong Persistent Dependence', 1222, 686, 25, 'anchor', {
        color: P.white,
        a: u,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{X_1 = X_2 = \\cdots = X_n} \\;\\text{ (never averages)}`, 1222, 734, 23, 'formula', {
        color: P.gloss,
        a: clamp(tF3 * 1.4),
        write: tF3,
        align: 'left',
      });
    }
  },

  // --------------------------------------------------------------------------
  // s46: Normal Versus Poisson Regimes for the Binomial Distribution
  // frames=4507 | speechFrames=4468 | all animations settle <= 4230 (277f calm hold!)
  // --------------------------------------------------------------------------
  s46_two_binomial_regimes: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 4220 << 4447!)
    const tPlane = onAt(b, 362, 84); // SEG 02: "binomial S_n sits under two different asymptotic approximations"
    const tNormReg = onAt(b, 822, 84); // SEG 03: "Regime One: Normal CLT regime, p fixed, n -> inf"
    const tNormMom = onAt(b, 1254, 84); // SEG 04: "np grows large ... normal mean np, variance np(1-p)"
    const tPoisReg = onAt(b, 1801, 84); // SEG 05: "Regime Two: Poisson regime, n -> inf, p -> 0, small np"
    const tPoisConv = onAt(b, 2441, 84); // SEG 06: "converge cleanly to Poisson(np)"
    const tConcrete = onAt(b, 2899, 72); // SEG 07: "two concrete numbers n and p"
    const tPtPois = onAt(b, 3101, 84); // SEG 08: "n = 1000, p = 0.001, np = 1 -> Poisson"
    const tPtNorm = onAt(b, 3539, 84); // SEG 09: "n = 500, p = 0.1, np = 50, sigma = 6.7 -> Normal"
    const tRule = onAt(b, 4121, 96); // SEG 10: "np > 10-20 prefer Normal, small np prefer Poisson" (settles 4217!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Two Asymptotic Regimes of Binomial(n, p)', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // =========================================================================
    // LEFT HERO STAGE (x = 152..1000, y = 166..732): LUMINOUS 2D (n, p) PHASE PLANE
    // Power warp (u, v) = ((n/1200)^0.35, p^0.35) renders np = const as EXACT hyperbolas!
    // =========================================================================
    const axMap = createAxes2D({
      x0: 156,
      x1: 988,
      y0: 726,
      y1: 168,
      xRange: [0, 1],
      yRange: [0, 1],
    });

    if (tPlane > 0.005) {
      const aM = ease(tPlane);

      // Upper-Right Emerald Normal / CLT Territory Polygon (above hyperbola np = 20)
      if (tNormReg > 0.005) {
        const aNR = ease(tNormReg);
        const uStart20 = Math.pow(20 / S46_NMAX, S46_EXP);
        const normPoly: Point[] = [];
        for (let i = 0; i <= 40; i++) {
          const u = mix(uStart20, 1.0, i / 40);
          const v = Math.min(1.0, s46HyperbolaV(u, 20));
          normPoly.push([axMap.px(u), axMap.py(v)]);
        }
        normPoly.push([axMap.px(1.0), axMap.py(1.0)]);
        normPoly.push([axMap.px(uStart20), axMap.py(1.0)]);
        g.poly(normPoly, {fill: P.green, fillAlpha: 0.14 * aNR, st: 0, a: aNR, main: false});
      }

      // Lower-Right Cyan Poisson Territory Polygon (below hyperbola np = 10)
      if (tPoisReg > 0.005) {
        const aPR = ease(tPoisReg);
        const uStart10 = Math.pow(10 / S46_NMAX, S46_EXP);
        const poisPoly: Point[] = [[axMap.px(0), axMap.py(0)], [axMap.px(1.0), axMap.py(0)]];
        for (let i = 40; i >= 0; i--) {
          const u = mix(uStart10, 1.0, i / 40);
          const v = Math.min(1.0, s46HyperbolaV(u, 10));
          poisPoly.push([axMap.px(u), axMap.py(v)]);
        }
        poisPoly.push([axMap.px(0), axMap.py(1.0)]);
        g.poly(poisPoly, {fill: P.cyan, fillAlpha: 0.13 * aPR, st: 0, a: aPR, main: false});

        // Soft Golden Hyperbolic Transition Ribbon np in [10, 20] + Glowing Center Hyperbola np = 15!
        const u10 = Math.pow(10 / S46_NMAX, S46_EXP);
        const u20 = Math.pow(20 / S46_NMAX, S46_EXP);
        const bandPoly: Point[] = [];
        for (let i = 0; i <= 36; i++) {
          const u = mix(u10, 1.0, i / 36);
          bandPoly.push([axMap.px(u), axMap.py(Math.min(1.0, s46HyperbolaV(u, 10)))]);
        }
        for (let i = 36; i >= 0; i--) {
          const u = mix(u20, 1.0, i / 36);
          bandPoly.push([axMap.px(u), axMap.py(Math.min(1.0, s46HyperbolaV(u, 20)))]);
        }
        g.poly(bandPoly, {fill: P.gold, fillAlpha: mix(0.18, 0.30, ease(tRule)) * aPR, st: 0, a: aPR, main: false});

        const hypPts: Point[] = [];
        const u15 = Math.pow(15 / S46_NMAX, S46_EXP);
        for (let i = 0; i <= 48; i++) {
          const u = mix(u15, 1.0, i / 48);
          hypPts.push([axMap.px(u), axMap.py(Math.min(1.0, s46HyperbolaV(u, 15)))]);
        }
        g.path(hypPts, P.gold, mix(3.0, 4.2, ease(tRule)), aPR * 0.96, true, false, mix(10, 16, ease(tRule)));

        // Hyperbola label placed cleanly in open left-mid space with crisp golden pointer to boundary!
        g.tex(`\\textcolor{${P.gold}}{np \\approx 10\\text{–}20}`, axMap.px(0.14), axMap.py(0.58), 23, 'formula', {
          a: aPR,
          glow: 10,
        });
        drawCalloutArc(g, [axMap.px(0.24), axMap.py(0.58)], [axMap.px(0.32), axMap.py(0.64)], {
          bend: -0.18,
          color: P.gold,
          st: 2.0,
          a: aPR * 0.9,
          t: tPoisReg,
          glow: 8,
        });
      }

      // Clean Phase Plane Axes with custom non-linear n and p tick marks (generous +28px clearance!)
      g.line([axMap.x0, axMap.y0, axMap.x1 + 28, axMap.y0], P.gloss, 2.4, aM * 0.92, true, true);
      g.line([axMap.x0, axMap.y0, axMap.x0, axMap.y1 - 24], P.gloss, 2.4, aM * 0.92, true, true);
      g.tex(`\\textcolor{${P.gloss}}{n}`, axMap.x1 + 48, axMap.y0, 26, 'formula', {a: aM});
      g.tex(`\\textcolor{${P.gloss}}{p}`, axMap.x0, axMap.y1 - 44, 26, 'formula', {a: aM});

      const nTicks: readonly [number, string][] = [
        [10, '10'],
        [100, '100'],
        [500, '500'],
        [1000, '1,000'],
      ];
      for (const [nv, lbl] of nTicks) {
        const sx = axMap.px(s46U(nv));
        g.line([sx, axMap.y0 - 5, sx, axMap.y0 + 6], P.gloss, 1.8, aM * 0.85);
        safeText(g, lbl, sx, axMap.y0 + 28, 20, 'number', {color: P.gloss, a: aM * 0.92});
      }

      const pTicks: readonly [number, string][] = [
        [0.001, '.001'],
        [0.01, '.01'],
        [0.1, '0.1'],
        [0.5, '0.5'],
        [1.0, '1.0'],
      ];
      for (const [pv, lbl] of pTicks) {
        const sy = axMap.py(s46V(pv));
        g.line([axMap.x0 - 6, sy, axMap.x0 + 5, sy], P.gloss, 1.8, aM * 0.85);
        safeText(g, lbl, axMap.x0 - 15, sy, 20, 'number', {color: P.gloss, a: aM * 0.92, align: 'right'});
      }

      // Territory Labels + Asymptotic Trajectory Arrows
      if (tNormReg > 0.005) {
        const aNR = ease(tNormReg);
        safeText(g, 'Normal / CLT Regime', axMap.px(0.66), axMap.py(0.86), 25, 'anchor', {
          color: P.green,
          a: aNR,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.green}}{p\\text{ fixed},\\; n \\to \\infty}`, axMap.px(0.66), axMap.py(0.77), 23, 'formula', {
          a: aNR,
          glow: 8,
        });
        // Horizontal emerald arrow showing fixed p, n -> infinity
        const yRay = axMap.py(0.66);
        g.line([axMap.px(0.46), yRay, mix(axMap.px(0.46), axMap.px(0.92), aNR), yRay], P.green, 2.8, aNR * 0.92, true, true, false, 10);
      }

      if (tPoisReg > 0.005) {
        const aPR = ease(tPoisReg);
        safeText(g, 'Poisson Regime', axMap.px(0.22), axMap.py(0.22), 25, 'anchor', {
          color: P.cyan,
          a: aPR,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.cyan}}{n \\to \\infty,\\; p \\to 0}`, axMap.px(0.22), axMap.py(0.11), 23, 'formula', {
          a: aPR,
          glow: 8,
        });
        // Curved cyan trajectory hugging small np downward-right, cleanly clear of territory label!
        drawCalloutArc(
          g,
          [axMap.px(0.36), axMap.py(0.34)],
          [axMap.px(0.84), axMap.py(0.09)],
          {bend: 0.22, color: P.cyan, st: 2.6, a: aPR * 0.9, t: tPoisReg, glow: 10},
        );
      }

      // Concrete Point #1: (n = 1000, p = 0.001) -> np = 1 in Lower-Right Cyan Territory (SEG 08)
      if (tPtPois > 0.005) {
        const aP1 = ease(tPtPois);
        const px1 = axMap.px(s46U(1000));
        const py1 = axMap.py(s46V(0.001));
        drawRing(g, px1, py1, 18, P.cyan, {st: 2.6, a: aP1, glow: 12});
        drawGlowDot(g, px1, py1, 7.5, P.cyan, {a: aP1, glow: 16});
        g.tex(`\\textcolor{${P.cyan}}{(1000,\\, 0.001)}`, px1 - 128, py1 - 44, 22, 'formula', {
          a: aP1,
          glow: 10,
        });
        drawCalloutArc(g, [px1 - 76, py1 - 24], [px1 - 16, py1 - 6], {
          bend: -0.15,
          color: P.cyan,
          st: 1.8,
          a: aP1 * 0.9,
          t: tPtPois,
          glow: 6,
        });
      }

      // Concrete Point #2: (n = 500, p = 0.1) -> np = 50 in Upper-Right Emerald Territory (SEG 09)
      if (tPtNorm > 0.005) {
        const aP2 = ease(tPtNorm);
        const px2 = axMap.px(s46U(500));
        const py2 = axMap.py(s46V(0.1));
        drawRing(g, px2, py2, 18, P.green, {st: 2.6, a: aP2, glow: 12});
        drawGlowDot(g, px2, py2, 7.5, P.green, {a: aP2, glow: 16});
        g.tex(`\\textcolor{${P.green}}{(500,\\, 0.1)}`, px2 + 106, py2 - 42, 22, 'formula', {
          a: aP2,
          glow: 10,
        });
        drawCalloutArc(g, [px2 + 64, py2 - 24], [px2 + 16, py2 - 6], {
          bend: 0.15,
          color: P.green,
          st: 1.8,
          a: aP2 * 0.9,
          t: tPtNorm,
          glow: 6,
        });
      }

      if (tConcrete > 0.005) {
        safeText(g, 'Phase Map  ·  Binomial(n, p)', 572, 124, 24, 'anchor', {
          color: P.gold,
          a: ease(tConcrete),
          weight: 700,
        });
      }
    }

    // =========================================================================
    // RIGHT TWIN LIVE HISTOGRAMS (x = 1126..1840) — Exact Binomials Locking Onto Their Limits!
    // =========================================================================
    g.line([1072, 122, 1072, 782], P.axis, 1.4, intro * 0.52, false, false, true);

    // ---- UPPER-RIGHT PANEL: EXACT BINOMIAL(500, 0.1) vs N(50, 45) (Normal / CLT Regime) ----
    if (tNormReg > 0.005) {
      const aNR = ease(tNormReg);
      const aNHi = ease(tPtNorm);

      // Header smoothly shifts from general Normal regime formula -> exact Binomial(500, 0.1) at SEG 09!
      const [genNOut, exNIn] = phaseSwap(tPtNorm);
      if (genNOut > 0.008) {
        g.tex(
          `\\textcolor{${P.green}}{\\text{Normal Regime: } \\mathcal{N}\\bigl(np,\\, np(1-p)\\bigr)}`,
          1480,
          132,
          24,
          'formula',
          {a: aNR * genNOut, glow: 10},
        );
      }
      if (exNIn > 0.008) {
        g.tex(
          `\\textcolor{${P.green}}{\\mathrm{Binomial}(500, 0.1)}\\;\\; (np = 50,\\; \\sigma \\approx 6.71)`,
          1480,
          132,
          24,
          'formula',
          {color: P.white, a: exNIn, glow: 12},
        );
      }

      const axN = createAxes2D({
        x0: 1132,
        x1: 1812,
        y0: 416,
        y1: 182,
        xRange: [26, 74],
        yRange: [0, 0.07],
      });
      drawCleanAxes(g, axN, {
        a: aNR * 0.9,
        xTicks: [30, 40, 50, 60, 70],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
      });

      // Exact Binomial(500, 0.1) bars (pure g.poly!)
      const sig500 = Math.sqrt(45);
      for (let k = 28; k <= 72; k++) {
        const pk = BINOM_500_P01[k];
        if (pk <= 1e-4) continue;
        const xL = axN.px(k - 0.44);
        const xR = axN.px(k + 0.44);
        const yT = axN.py(pk * aNR);
        drawVBar(g, xL, xR, axN.y0, yT, P.cyan, {
          fill2: P.green,
          fillAlpha: mix(0.28, 0.46, aNHi),
          st: 1.1,
          a: aNR * 0.92,
          glow: mix(4, 10, aNHi),
          main: false,
        });
      }

      // Exact N(50, 45) symmetric emerald Gaussian curve locking tightly over every bar!
      if (tNormMom > 0.005) {
        const aBell = ease(tNormMom);
        drawCurve2D(g, axN, (x) => normalPdf(x, 50, sig500), {
          xMin: 27,
          xMax: 73,
          color: P.green,
          st: mix(3.4, 4.4, aNHi),
          a: aBell,
          t: tNormMom,
          glow: mix(10, 16, aNHi),
          steps: 96,
        });
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(50, 45)}`, 1732, 224, 24, 'formula', {
          a: aBell,
          glow: 10,
        });
      }
    }

    // ---- LOWER-RIGHT PANEL: EXACT BINOMIAL(1000, 0.001) vs POISSON(1) (Poisson Regime) ----
    if (tPoisReg > 0.005) {
      const aPR = ease(tPoisReg);
      const aPHi = ease(tPtPois);
      g.line([1120, 474, 1844, 474], P.axis, 1.3, aPR * 0.52, false, false, true);

      const [genPOut, exPIn] = phaseSwap(tPtPois);
      if (genPOut > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\text{Poisson Regime: } \\mathrm{Poisson}(np)}`,
          1480,
          508,
          24,
          'formula',
          {a: aPR * genPOut, glow: 10},
        );
      }
      if (exPIn > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\mathrm{Binomial}(1000, 0.001)}\\;\\; (np = 1) \\approx \\mathrm{Poisson}(1)`,
          1480,
          508,
          23,
          'formula',
          {color: P.white, a: exPIn, glow: 12},
        );
      }

      const axP = createAxes2D({
        x0: 1132,
        x1: 1812,
        y0: 742,
        y1: 554,
        xRange: [-0.6, 5.6],
        yRange: [0, 0.44],
      });
      drawCleanAxes(g, axP, {
        a: aPR * 0.9,
        xTicks: [0, 1, 2, 3, 4, 5],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
      });

      // Exact Binomial(1000, 0.001) bars + exact Poisson(1) golden target orbs locking right on top!
      for (let k = 0; k <= 5; k++) {
        const pkB = BINOM_1000_P001[k];
        const pkP = POIS_1[k];
        const xc = axP.px(k);
        const yTB = axP.py(pkB * aPR);
        drawVBar(g, xc - 32, xc + 32, axP.y0, yTB, P.cyan, {
          fill2: P.blue,
          fillAlpha: mix(0.32, 0.50, aPHi),
          st: 2.2,
          a: aPR,
          glow: mix(8, 14, aPHi),
        });
        if (tPoisConv > 0.005) {
          const aDot = ease(tPoisConv);
          const yTP = axP.py(pkP);
          drawRing(g, xc, yTP, 10, P.gold, {st: 2.2, a: aDot, glow: 10});
          drawGlowDot(g, xc, yTP, 4.2, P.gold, {a: aDot, glow: 10});
        }
      }
      if (tPoisConv > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{\\circ\\; \\mathrm{Poisson}(1)}\\;\\text{ (skewed!)}`, 1678, 594, 23, 'formula', {
          color: P.gloss,
          a: ease(tPoisConv),
          glow: 8,
        });
      }
    }

    // ---- BOTTOM RULE OF THUMB BANNER (y = 834 << 885, SEG 10) ----
    if (tRule > 0.005) {
      const aRl = ease(tRule);
      g.line([164, 796, mix(164, 1756, aRl), 796], P.gold, 1.6, aRl * 0.65, false, false, false, 8);
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Rule of Thumb:}} \\quad \\textcolor{${P.green}}{np > 10\\text{–}20 \\implies \\text{Normal}} \\qquad\\big|\\qquad \\textcolor{${P.cyan}}{\\text{small } np \\implies \\text{Poisson}}`,
        960,
        836,
        28,
        'formula',
        {color: P.white, a: clamp(tRule * 1.4), write: tRule, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s47: 300gsm Archival Cotton-Paper Plate #3 · De Moivre-Laplace & Regimes (§5.4)
  // frames=4477 | speechFrames=4438
  // - STRICTLY PAPER_INK.* + ink: 'fountain' g.tex, ZERO CJK, ZERO g.rect()
  // - ALL motion finishes STRICTLY BEFORE floor(0.65 * 4477) = 2910!
  //   (Last cue tRightBody finishes at f = 2878 < 2910 -> 1599f rock-solid static hold,
  //    60-frame settled shimmer = 0!)
  // --------------------------------------------------------------------------
  s47_deml_and_regimes_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    // Exact word-locked cues from act6_sheet.txt (ALL settle <= 2878 < 2910 = 0.65 * 4477!)
    const tLeftHdr = onAt(b, 330, 66); // SEG 02: left column De Moivre-Laplace (settles 396)
    const tLeftCdf = onAt(b, 701, 78); // SEG 03: Binomial(36, 1/2) 0.8413 -> 0.8790 vs 0.8785 (settles 779)
    const tLeftPmf = onAt(b, 1319, 84); // SEG 04: [18.5, 19.5] 0.1240 vs 0.1251 + watercolor bar sketch (settles 1403)
    const tLeftHist = onAt(b, 1930, 66); // SEG 05: de Moivre 1733 & Laplace 1812 (settles 1996)
    const tRightParadox = onAt(b, 2392, 72); // SEG 06: right column Poisson paradox (settles 2464)
    const tRightBody = onAt(b, 2794, 84); // SEG 07..10: failure checklist + booktabs Regime Guide (settles 2878 < 2910!)

    // Full-frame 300gsm archival cotton-paper specimen: x in [96..1824], y in [64..856] (y=885..1080 spotless #000000!)
    const px = 96;
    const py = 64;
    const pw = 1728;
    const ph = 792;
    g.paper([px, py, pw, ph], intro, 2067);

    // Top Header & Double Booktabs Rule (exact parity with Plates I & II!)
    safeText(g, 'Plate III  ·  De Moivre–Laplace & Asymptotic Regimes', px + 46, py + 38, 26, 'anchor', {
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
    g.booktabsRule(px + 44, px + pw - 44, py + 66, INK.carbon, {a: intro * 0.92, double: true, seed: 941});

    // Vertical Two-Column Monograph Spine (x = 960, y = py+82 .. py+ph-74)
    if (tLeftHdr > 0.005) {
      g.inkLine([960, py + 82, 960, py + ph - 74], INK.faintRule, {
        st: 1.4,
        a: tLeftHdr * 0.62,
        t: tLeftHdr,
        wobble: 0.22,
        wetTip: false,
        seed: 943,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 142..938): (I) De Moivre-Laplace & ±1/2 Continuity Correction
    // =========================================================================
    if (tLeftHdr > 0.005) {
      g.watercolor([px + 46, py + 82, 796, 628], INK.prussianWash, {a: tLeftHdr * 0.06, t: tLeftHdr, seed: 947});
      safeText(g, '(I)  De Moivre–Laplace  ·  ±1/2 Correction', px + 62, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftHdr,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `S_{36} \\sim \\mathrm{Binomial}(36,\\, \\tfrac{1}{2})`,
        px + 824,
        py + 108,
        19,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tLeftHdr * 1.3), write: tLeftHdr, ink: 'fountain'},
      );
    }

    // CDF Continuity Correction Leap Block (SEG 03)
    if (tLeftCdf > 0.005) {
      g.watercolor([px + 64, py + 136, 760, 114], INK.emeraldWash, {a: tLeftCdf * 0.14, t: tLeftCdf, seed: 953});
      g.tex(
        `\\mu = 18,\\;\\; \\sigma = 3 \\;\\implies\\; P(S_{36} \\le 21) \\text{ via } \\textcolor{${INK.ochre}}{21.5}`,
        540,
        py + 168,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftCdf * 1.3), write: tLeftCdf, ink: 'fountain'},
      );
      g.tex(
        `\\text{Naive } \\textcolor{${INK.vermilion}}{0.8413} \\;\\longrightarrow\\; \\Phi(1.17) = \\textcolor{${INK.emerald}}{0.8790} \\quad (\\text{exact } 0.8785,\\; \\textcolor{${INK.ochre}}{74\\times})`,
        540,
        py + 216,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tLeftCdf * 1.3), write: tLeftCdf, ink: 'fountain'},
      );
    }

    // Single-Point PMF & Hand-Inked [18.5, 19.5] Watercolor Bar Sketch (SEG 04)
    if (tLeftPmf > 0.005) {
      g.watercolor([px + 64, py + 264, 760, 102], INK.goldWash, {a: tLeftPmf * 0.18, t: tLeftPmf, seed: 961});
      g.tex(
        `P(S_{36} = 19) \\approx P\\bigl(\\textcolor{${INK.ochre}}{18.5} \\le S_{36} \\le \\textcolor{${INK.ochre}}{19.5}\\bigr)`,
        540,
        py + 294,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftPmf * 1.3), write: tLeftPmf, ink: 'fountain'},
      );
      g.tex(
        `\\Phi(0.50) - \\Phi(0.17) = \\textcolor{${INK.emerald}}{0.1240} \\qquad (\\text{exact } \\textcolor{${INK.prussian}}{0.1251})`,
        540,
        py + 338,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftPmf * 1.3), write: tLeftPmf, ink: 'fountain'},
      );

      // Hand-inked Binomial(36, 0.5) miniature around k = 14..23 with glowing watercolor [18.5, 19.5] bar!
      const axMini = createAxes2D({
        x0: px + 88,
        x1: px + 796,
        y0: py + 586,
        y1: py + 402,
        xRange: [13.5, 23.5],
        yRange: [0, 0.16],
      });

      for (let k = 14; k <= 23; k++) {
        const pk = BINOM_36_HALF[k];
        const xL = axMini.px(k - 0.5);
        const xR = axMini.px(k + 0.5);
        const yT = axMini.py(pk);
        const is19 = k === 19;
        // Soft watercolor bar fill (emerald highlight on [18.5, 19.5], pale Prussian on neighbors)
        g.watercolor([xL + 2, yT, xR - xL - 4, axMini.y0 - yT], is19 ? INK.emeraldWash : INK.prussianWash, {
          a: tLeftPmf * (is19 ? 0.52 : 0.14),
          t: tLeftPmf,
          seed: 970 + k,
        });
        // Delicate fountain-pen bar outline
        g.path(
          [
            [xL + 1, axMini.y0],
            [xL + 1, yT],
            [xR - 1, yT],
            [xR - 1, axMini.y0],
          ],
          is19 ? INK.emerald : INK.faintRule,
          is19 ? 2.2 : 1.1,
          tLeftPmf * (is19 ? 0.96 : 0.65),
          false,
          false,
          0,
        );
      }

      // Fountain-pen baseline & continuous N(18, 9) bell curve overlaid across bars
      g.inkLine([axMini.x0, axMini.y0, axMini.x1 + 14, axMini.y0], INK.carbon, {
        st: 1.7,
        a: tLeftPmf * 0.92,
        t: tLeftPmf,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 991,
      });
      const nPts: Point[] = [];
      for (let i = 0; i <= 64; i++) {
        const xv = mix(13.6, 23.4, i / 64);
        nPts.push([axMini.px(xv), axMini.py(normalPdf(xv, 18, 3))]);
      }
      drawInkCurve(g, nPts, INK.prussian, {st: 2.6, a: tLeftPmf * 0.95, t: tLeftPmf});

      // Crisp ochre midpoint lines at 18.5 & 19.5 + callout annotation
      const sx185 = axMini.px(18.5);
      const sx195 = axMini.px(19.5);
      g.inkLine([sx185, axMini.y0, sx185, py + 414], INK.ochre, {
        st: 1.8,
        a: tLeftPmf * 0.9,
        t: tLeftPmf,
        dashed: true,
        wobble: 0.1,
        wetTip: false,
        seed: 997,
      });
      g.inkLine([sx195, axMini.y0, sx195, py + 414], INK.ochre, {
        st: 1.8,
        a: tLeftPmf * 0.9,
        t: tLeftPmf,
        dashed: true,
        wobble: 0.1,
        wetTip: false,
        seed: 1009,
      });
      g.tex(`18`, axMini.px(18), py + 612, 18, 'formula', {color: INK.sepia, a: tLeftPmf, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{19}`, axMini.px(19), py + 612, 19, 'formula', {a: tLeftPmf, ink: 'fountain'});
      g.tex(`21`, axMini.px(21), py + 612, 18, 'formula', {color: INK.sepia, a: tLeftPmf, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.ochre}}{[18.5,\\, 19.5]}`, axMini.px(21.6), py + 432, 19, 'formula', {
        a: tLeftPmf,
        ink: 'fountain',
      });
      g.inkBezier(
        [axMini.px(20.6), py + 436],
        [axMini.px(20.1), py + 448],
        [axMini.px(19.8), py + 462],
        [axMini.px(19.55), py + 476],
        INK.ochre,
        {st: 1.5, a: tLeftPmf * 0.88, t: tLeftPmf, arrow: true, wobble: 0.12, wetTip: false, seed: 1013},
      );
    }

    // Historical Lineage Note at foot of Left Column (SEG 05)
    if (tLeftHist > 0.005) {
      g.booktabsRule(px + 64, 922, py + 642, INK.faintRule, {a: tLeftHist * 0.6, t: tLeftHist, double: false, seed: 1019});
      safeText(g, 'de Moivre (1733)  ·  Laplace (1812, general p)', 540, py + 676, 20, 'gloss', {
        color: INK.sepia,
        a: tLeftHist * 0.94,
        weight: 700,
      });
    }

    // =========================================================================
    // RIGHT COLUMN (x = 980..1778): (II) Poisson Paradox, Failure Modes & Booktabs Regime Guide
    // Settles 100% at f = 2878 < 2910 = floor(0.65 * 4477) -> 60f shimmer = 0!
    // =========================================================================
    if (tRightParadox > 0.005) {
      g.watercolor([980, py + 82, 798, 628], INK.goldWash, {a: tRightParadox * 0.07, t: tRightParadox, seed: 1021});
      safeText(g, '(II)  Poisson Paradox & Failure Modes', 996, py + 108, 22, 'gloss', {
        color: INK.ochre,
        a: tRightParadox,
        align: 'left',
        weight: 700,
      });
      g.tex(`X = \\sum_{i=1}^n X_i`, px + pw - 60, py + 108, 19, 'formula', {
        color: INK.sepia,
        align: 'right',
        a: clamp(tRightParadox * 1.3),
        write: tRightParadox,
        ink: 'fountain',
      });

      // Poisson Subdivision Paradox Block
      g.watercolor([996, py + 134, 764, 96], INK.vermilionWash, {a: tRightParadox * 0.16, t: tRightParadox, seed: 1031});
      g.watercolor([996, py + 134, 8, 96], INK.vermilion, {a: tRightParadox * 0.85, t: tRightParadox, style: 'bar', seed: 1033});
      g.tex(
        `\\textcolor{${INK.prussian}}{X \\sim \\mathrm{Poisson}(1)}, \\quad \\textcolor{${INK.vermilion}}{X_i \\sim \\mathrm{Poisson}(1/n)} \\;\\text{ shifts with } n`,
        1386,
        py + 166,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightParadox * 1.3), write: tRightParadox, ink: 'fountain'},
      );
      safeText(g, 'Breaks fixed-distribution law (triangular array)', 1386, py + 206, 20, 'gloss', {
        color: INK.vermilion,
        a: tRightParadox * 0.94,
        weight: 700,
      });
    }

    // Complete Failure Checklist + Booktabs Normal vs Poisson Regime Guide (settles f = 2878 < 2910!)
    if (tRightBody > 0.005) {
      // Compact 3-Item CLT Failure Checklist (y = py + 248..384)
      safeText(g, 'Three Classic CLT Failure Modes', 1002, py + 260, 20, 'gloss', {
        color: INK.carbon,
        a: tRightBody,
        align: 'left',
        weight: 700,
      });
      g.watercolor([996, py + 282, 764, 112], INK.irisWash, {a: tRightBody * 0.12, t: tRightBody, seed: 1039});
      safeText(g, '1. Moving distribution with n (Poisson(1/n))', 1018, py + 304, 20, 'gloss', {
        color: INK.carbon,
        a: tRightBody * 0.95,
        align: 'left',
      });
      safeText(g, '2. Infinite variance / heavy tails  (Cauchy, shocks)', 1018, py + 338, 20, 'gloss', {
        color: INK.carbon,
        a: tRightBody * 0.95,
        align: 'left',
      });
      safeText(g, '3. Strong persistent dependence  (identical copies)', 1018, py + 372, 20, 'gloss', {
        color: INK.carbon,
        a: tRightBody * 0.95,
        align: 'left',
      });

      // Booktabs Normal vs Poisson Regime Guide (y = py + 414..686)
      safeText(g, 'Binomial(n, p)  ·  Normal vs. Poisson Regime Guide', 1002, py + 422, 21, 'gloss', {
        color: INK.prussian,
        a: tRightBody,
        align: 'left',
        weight: 700,
      });

      const tbX0 = 996;
      const tbX1 = 1760;
      const tbTop = py + 448;
      const tbMid = py + 488;
      const tbBot = py + 626;
      const colX = [tbX0 + 82, tbX0 + 278, tbX0 + 474, tbX0 + 662];

      g.booktabsRule(tbX0, tbX1, tbTop, INK.carbon, {a: tRightBody * 0.88, t: tRightBody, double: false, seed: 1049});
      g.booktabsRule(tbX0, tbX1, tbMid, INK.faintRule, {a: tRightBody * 0.72, t: tRightBody, double: false, seed: 1051});
      g.booktabsRule(tbX0, tbX1, tbBot, INK.carbon, {a: tRightBody * 0.88, t: tRightBody, double: false, seed: 1061});

      safeText(g, 'Regime', colX[0], tbTop + 20, 20, 'gloss', {color: INK.sepia, a: tRightBody, weight: 700});
      safeText(g, 'Asymptotics', colX[1], tbTop + 20, 20, 'gloss', {color: INK.sepia, a: tRightBody, weight: 700});
      safeText(g, 'Rule', colX[2], tbTop + 20, 20, 'gloss', {color: INK.ochre, a: tRightBody, weight: 700});
      safeText(g, 'Limit', colX[3], tbTop + 20, 20, 'gloss', {color: INK.prussian, a: tRightBody, weight: 700});

      // Row 1: Normal / CLT Regime
      g.watercolor([tbX0 + 4, tbMid + 8, tbX1 - tbX0 - 8, 56], INK.emeraldWash, {a: tRightBody * 0.18, t: tRightBody, seed: 1063});
      safeText(g, 'Normal', colX[0], tbMid + 36, 20, 'gloss', {color: INK.emerald, a: tRightBody, weight: 700});
      g.tex(`p\\text{ fixed},\\; n \\to \\infty`, colX[1], tbMid + 36, 18, 'formula', {color: INK.carbon, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{np > 10\\text{–}20}`, colX[2], tbMid + 36, 19, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\mathcal{N}(np,\\, npq)`, colX[3], tbMid + 36, 18, 'formula', {color: INK.emerald, a: tRightBody, ink: 'fountain'});

      // Row 2: Poisson Regime
      g.watercolor([tbX0 + 4, tbMid + 74, tbX1 - tbX0 - 8, 56], INK.prussianWash, {a: tRightBody * 0.16, t: tRightBody, seed: 1069});
      safeText(g, 'Poisson', colX[0], tbMid + 102, 20, 'gloss', {color: INK.prussian, a: tRightBody, weight: 700});
      g.tex(`p \\to 0,\\; n \\to \\infty`, colX[1], tbMid + 102, 18, 'formula', {color: INK.carbon, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.prussian}}{\\text{small } np}`, colX[2], tbMid + 102, 19, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\mathrm{Poisson}(np)`, colX[3], tbMid + 102, 18, 'formula', {color: INK.prussian, a: tRightBody, ink: 'fountain'});

      // Concrete Numerical Benchmarks beneath booktabs table (y = py + 676)
      g.tex(
        `\\textcolor{${INK.emerald}}{(500, 0.1): np=50 \\to \\mathcal{N}} \\qquad\\big|\\qquad \\textcolor{${INK.prussian}}{(1000, 0.001): np=1 \\to \\mathrm{Poisson}(1)}`,
        1378,
        py + 676,
        18,
        'formula',
        {color: INK.carbon, a: tRightBody, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 828 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 60, INK.carbon, {a: intro * 0.9, double: true, seed: 1087});
    safeText(g, 'De Moivre-Laplace & Asymptotic Regimes', px + 46, py + ph - 28, 19, 'source', {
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

  // --------------------------------------------------------------------------
  // s48: Chapter Five Finale and Gateway to Statistical Inference
  // frames=4665 | speechFrames=4575 | all animations settle <= 4565 (100f calm hold!)
  // Full radial orbital constellation across #000000 uniting every jewel of Lecture 20!
  // ZERO "Next:" / ZERO "Act N" bumpers!
  // --------------------------------------------------------------------------
  s48_l20_grand_constellation: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act6_sheet.txt (all settle <= 4560 << 4605!)
    const tCore = onAt(b, 95, 96); // SEG 01: "entire[95] constellation[122] of Lecture Twenty"
    const tJ1 = onAt(b, 518, 90); // SEG 02: "standardization[518] Z_n = (S_n - n mu)/(sigma sqrt(n))"
    const tJ2 = onAt(b, 955, 90); // SEG 03: "mu[955] and sigma squared -> universal normal CDF Phi"
    const tJ3 = onAt(b, 1510, 96); // SEG 04: "Brownian[1510] motion, heavy tails, period 3 CDF"
    const tJ4 = onAt(b, 2074, 96); // SEG 05: "cargo[2131] 2.74% & polling 9,604 -> 1,067"
    const tJ5 = onAt(b, 2729, 96); // SEG 06: "unlocked[2729] 74-fold half-unit continuity leap"
    const tJ6 = onAt(b, 3019, 96); // SEG 07: "Poisson[3028] paradox ... CLT works/fails & two regimes"
    const tCh5 = onAt(b, 3394, 96); // SEG 08: "Markov[3394], Chebyshev, WLLN, CLT locked in place"
    const tSwitch = onAt(b, 4039, 72); // SEG 09: "switch[4088] gears completely" -> phaseSwap bottom rail!
    const tHorizon = onAt(b, 4364, 84); // SEG 10: "launch[4364] our grand frontier"
    const tInf = onAt(b, 4464, 84); // SEG 10: "Statistical[4531] Inference" (settles 4548 << 4573!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Lecture 20  ·  Central Limit Theorem Constellation', 960, 48, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    const cx = 960;
    const cy = 428;

    // ---- AMBIENT ORBITAL ELLIPSES & RADIAL CONSTELLATION RINGS (100% STATIC, ZERO SHIMMER!) ----
    if (tCore > 0.005) {
      const aC = ease(tCore);
      // Outer and inner subtle golden/blue orbital tracks connecting all 6 jewels
      drawArcSegment(g, cx, cy, 620, 244, 0, Math.PI * 2, P.axis, {st: 1.4, a: aC * 0.44, glow: 0, steps: 96, dashed: true});
      drawArcSegment(g, cx, cy, 410, 178, 0, Math.PI * 2, P.blue, {st: 1.1, a: aC * 0.28, glow: 0, steps: 80});

      // ---- CENTER RADIANT CLT CORE MEDALLION ((960, 428), r = 92) ----
      drawRing(g, cx, cy, 98, P.gold, {st: 1.4, a: aC * 0.56, glow: 10, segs: 56});
      drawRing(g, cx, cy, 86, P.green, {st: 3.4, a: aC * 0.96, glow: 16, segs: 56});
      // Soft filled dark-emerald core halo
      const corePts: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        corePts.push([cx + Math.cos(th) * 84, cy + Math.sin(th) * 84]);
      }
      g.poly(corePts, {fill: P.green, fillAlpha: 0.14 * aC, st: 0, a: aC, main: false});

      // Glowing emerald standard normal bell nestled cleanly inside core
      const axCore = createAxes2D({
        x0: cx - 64,
        x1: cx + 64,
        y0: cy + 16,
        y1: cy - 52,
        xRange: [-3, 3],
        yRange: [0, 0.44],
      });
      drawShadedUnder(g, axCore, (x) => normalPdf(x, 0, 1), -2.9, 2.9, P.green, {
        fillAlpha: 0.34,
        a: aC,
        lineColor: P.green,
        st: 3.0,
        glow: 12,
        steps: 44,
      });
      g.line([axCore.x0, axCore.y0, axCore.x1, axCore.y0], P.gloss, 1.5, aC * 0.78);
      g.tex(`\\textcolor{${P.gold}}{\\text{CLT}}`, cx, cy + 46, 26, 'formula', {a: aC, glow: 12});
    }

    // ---- HELPER FOR EACH OF THE 6 ORBITAL JEWELS (ZERO OVERLAPS!) ----
    const drawJewel = (
      jx: number,
      jy: number,
      col: string,
      glyphLatex: string,
      title: string,
      subLatex: string,
      tIn: number,
      labelPos: 'below' | 'above' | 'left' | 'right' = 'below',
    ) => {
      if (tIn <= 0.005) return;
      const u = ease(tIn);
      const rNode = mix(24, 34, u);

      // Luminous radial constellation spoke from CLT core rim -> jewel rim
      const dx = jx - cx;
      const dy = jy - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const xStart = cx + ux * 102;
      const yStart = cy + uy * 102;
      const xEnd = jx - ux * (rNode + 8);
      const yEnd = jy - uy * (rNode + 8);
      g.line([xStart, yStart, mix(xStart, xEnd, u), mix(yStart, yEnd, u)], col, 2.2, u * 0.74, false, false, false, 8);

      // Jewel double ring + glowing symbol inside
      drawRing(g, jx, jy, rNode + 8, col, {st: 1.1, a: u * 0.45, glow: 6, segs: 36});
      drawRing(g, jx, jy, rNode, col, {st: 3.0, a: u, glow: 14, segs: 36});
      g.tex(glyphLatex, jx, jy, 24, 'formula', {color: col, a: u, glow: 10});

      // Positioned title & compact math readout with guaranteed zero collision!
      if (labelPos === 'below') {
        safeText(g, title, jx, jy + 62, 23, 'anchor', {color: P.white, a: u, weight: 700});
        g.tex(subLatex, jx, jy + 96, 21, 'formula', {color: P.gloss, a: u * 0.94, glow: 6});
      } else if (labelPos === 'above') {
        safeText(g, title, jx, jy - 94, 23, 'anchor', {color: P.white, a: u, weight: 700});
        g.tex(subLatex, jx, jy - 60, 21, 'formula', {color: P.gloss, a: u * 0.94, glow: 6});
      } else if (labelPos === 'left') {
        safeText(g, title, jx - 54, jy - 24, 23, 'anchor', {color: P.white, a: u, align: 'right', weight: 700});
        g.tex(subLatex, jx - 54, jy + 26, 21, 'formula', {color: P.gloss, a: u * 0.94, align: 'right', glow: 6});
      } else {
        safeText(g, title, jx + 54, jy - 24, 23, 'anchor', {color: P.white, a: u, align: 'left', weight: 700});
        g.tex(subLatex, jx + 54, jy + 26, 21, 'formula', {color: P.gloss, a: u * 0.94, align: 'left', glow: 6});
      }
    };

    // 1. Upper-Left (SEG 02): Standardization Z_n
    drawJewel(
      534,
      248,
      P.cyan,
      `Z_n`,
      'Standardization',
      `\\frac{S_n - n\\mu}{\\sigma\\sqrt{n}}`,
      tJ1,
      'left',
    );

    // 2. Top-Center (SEG 03): Universality & CDF Phi(c)
    drawJewel(
      960,
      212,
      P.green,
      `\\Phi`,
      'Universality & CDF',
      `(\\mu, \\sigma^2) \\to \\Phi(c)`,
      tJ2,
      'above',
    );

    // 3. Upper-Right (SEG 04): Brownian Motion, Heavy Tails & Lattice CDF
    drawJewel(
      1386,
      248,
      P.purple,
      `B_t`,
      'Brownian & Heavy Tails',
      `\\text{Noise · Tails · CDF}`,
      tJ3,
      'right',
    );

    // 4. Lower-Right (SEG 05-06a): Cargo 2.74% & Polling 9,604 -> 1,067
    drawJewel(
      1386,
      598,
      P.gold,
      `1.96`,
      'Cargo & Polling',
      `2.74\\%\\;\\cdot\\; 9{,}604 \\to 1{,}067`,
      tJ4,
      'right',
    );

    // 5. Bottom-Center (SEG 06b): De Moivre-Laplace ±1/2 Continuity Correction
    drawJewel(
      960,
      628,
      P.lightCyan,
      `\\pm\\tfrac{1}{2}`,
      'De Moivre–Laplace',
      `0.8790\\; (74\\times)\\;\\cdot\\; 0.1240`,
      tJ5,
      'below',
    );

    // 6. Lower-Left (SEG 07): Fixed-Dist. Law & Two Binomial Regimes
    drawJewel(
      534,
      598,
      P.coral,
      `np`,
      'Fixed Dist. & Regimes',
      `np > 10\\text{–}20\\;\\text{ vs. }\\mathrm{Poisson}`,
      tJ6,
      'left',
    );

    // ---- BOTTOM HORIZON RAIL (y = 772..854 << 885): phaseSwap Chapter 5 Complete -> Statistical Inference Horizon! ----
    const [ch5Out, infIn] = phaseSwap(tSwitch);

    // Phase 1 (SEG 08): Chapter 5 Limit Theorems Complete (Markov -> Chebyshev -> WLLN -> CLT)
    if (tCh5 > 0.005 && ch5Out > 0.008) {
      const a5 = ease(tCh5) * ch5Out;
      g.line([210, 774, mix(210, 1710, ease(tCh5)), 774], P.gold, 1.8, a5 * 0.72, false, false, false, 10);
      safeText(g, 'Chapter 5  ·  Markov · Chebyshev · WLLN · CLT', 960, 822, 25, 'anchor', {
        color: P.gold,
        a: a5,
        weight: 700,
      });
    }

    // Phase 2 (SEG 09-10): Radiant Golden Horizon — Gateway to Statistical Inference (ZERO "Next:" / "Act N"!)
    if (infIn > 0.008 && tHorizon > 0.005) {
      const aH = infIn * ease(tHorizon);
      const aInf = infIn * ease(tInf);
      // Graceful golden sunrise horizon arc rising softly below constellation (endpoints y=831 << 885!)
      drawArcSegment(g, 960, 960, 640, 188, Math.PI * 1.24, Math.PI * 1.76, P.gold, {
        st: 2.6,
        a: aH * 0.86,
        glow: 12,
        steps: 64,
        main: true,
      });
      if (aInf > 0.008) {
        drawGlowDot(g, 636, 826, 5.5, P.gold, {a: aInf, glow: 14});
        drawGlowDot(g, 1284, 826, 5.5, P.gold, {a: aInf, glow: 14});
        safeText(g, 'Frontier Ahead  ·  Statistical Inference', 960, 826, 29, 'anchor', {
          color: P.gold,
          a: aInf,
          weight: 700,
        });
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
