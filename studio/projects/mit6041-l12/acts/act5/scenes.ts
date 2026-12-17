import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L12 Act 5
// (Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact log-gamma via Lanczos approximation for exact Gamma(k*alpha, beta) random-sum densities. */
function logGamma(z: number): number {
  const c = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953,
  ];
  let x = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < c.length; j++) {
    x += 1;
    ser += c[j] / x;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / z);
}

/** Exact Gamma(shape, rate) PDF with mean = shape / rate and variance = shape / rate^2. */
function gammaPdf(x: number, shape: number, rate: number): number {
  if (x <= 1e-4) return 0;
  const lp = shape * Math.log(rate) - logGamma(shape) + (shape - 1) * Math.log(x) - rate * x;
  return Math.exp(lp);
}

/** Exact Poisson(lambda) PMF truncated & renormalized cleanly over n = 0..5 for bookstore count N. */
const STORE_PMF_N: readonly number[] = (() => {
  const lam = 2.4;
  const raw: number[] = [];
  let fact = 1;
  let sum = 0;
  for (let k = 0; k <= 5; k++) {
    if (k > 0) fact *= k;
    const v = Math.exp(-lam) * (lam ** k) / fact;
    raw.push(v);
    sum += v;
  }
  return raw.map((v) => v / sum);
})();

/** Smooth arc polyline helper. */
function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  segs = 36,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Pure g.poly quadrilateral band (ZERO g.rect()!). */
function drawQuadBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.28,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.006 || Math.abs(x1 - x0) < 0.6 || Math.abs(y1 - y0) < 0.6) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, fill2, fillAlpha, line, st, a: clamp(a), glow, main},
  );
}

/** Filled translucent polygon beneath fn(x) on Axes2D (ZERO g.rect()). */
function drawAreaUnder(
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
    steps = 64,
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
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 6, Math.min(yBase, ax.py(Math.max(0, fn(xv)))));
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

/** Crisp 3B1B lollipop PMF stem (vertical shaft + glowing cap dot, ZERO g.rect()). */
function drawStem(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  color: string,
  {
    a = 1,
    st = 4.2,
    dotR = 6.8,
    glow = 10,
    grow = 1,
    ringColor,
  }: {
    a?: number;
    st?: number;
    dotR?: number;
    glow?: number;
    grow?: number;
    ringColor?: string;
  } = {},
): void {
  const gAmt = clamp(grow);
  if (a <= 0.006 || gAmt <= 0.006) return;
  const sx = ax.px(xVal);
  const sy0 = ax.py(ax.yRange[0]);
  const sy1 = mix(sy0, ax.py(yVal), gAmt);
  if (Math.abs(sy0 - sy1) > 1.5) {
    g.line([sx, sy0, sx, sy1], color, st, clamp(a * 0.95), false, true, false, glow * 0.7);
  }
  drawGlowDot(g, sx, sy1, dotR * Math.min(1, 0.45 + 0.55 * gAmt), color, {
    a: clamp(a),
    glow,
    core: P.white,
    coreRatio: 0.36,
    main: true,
  });
  if (ringColor) {
    drawRing(g, sx, sy1, dotR + 5.0, ringColor, {st: 2.0, a: clamp(a * 0.88), glow: glow * 0.6});
  }
}

/** Minimalist 3B1B geometric open-book vector glyph (pure curves & poly, ZERO g.rect()). */
function drawOpenBook(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  {a = 1, glow = 8, fillAlpha = 0.22}: {a?: number; glow?: number; fillAlpha?: number} = {},
): void {
  if (a <= 0.008 || size <= 2) return;
  const w = size;
  const h = size * 0.58;
  // Subtle translucent open-book wing polygons (left & right curving spreads)
  const leftWing: Point[] = [
    [cx, cy + h * 0.46],
    [cx - w * 0.48, cy + h * 0.22],
    [cx - w * 0.95, cy + h * 0.34],
    [cx - w * 0.95, cy - h * 0.46],
    [cx - w * 0.48, cy - h * 0.56],
    [cx, cy - h * 0.30],
  ];
  const rightWing: Point[] = [
    [cx, cy + h * 0.46],
    [cx + w * 0.48, cy + h * 0.22],
    [cx + w * 0.95, cy + h * 0.34],
    [cx + w * 0.95, cy - h * 0.46],
    [cx + w * 0.48, cy - h * 0.56],
    [cx, cy - h * 0.30],
  ];
  g.poly(leftWing, {fill: color, fillAlpha, a: clamp(a), st: 0, main: false});
  g.poly(rightWing, {fill: color, fillAlpha, a: clamp(a), st: 0, main: false});

  // Crisp calligraphic top & bottom page curves
  g.bezier(
    [cx, cy - h * 0.30],
    [cx - w * 0.36, cy - h * 0.66],
    [cx - w * 0.74, cy - h * 0.58],
    [cx - w * 0.95, cy - h * 0.44],
    color,
    {st: 2.3, a: clamp(a), glow},
  );
  g.bezier(
    [cx, cy - h * 0.30],
    [cx + w * 0.36, cy - h * 0.66],
    [cx + w * 0.74, cy - h * 0.58],
    [cx + w * 0.95, cy - h * 0.44],
    color,
    {st: 2.3, a: clamp(a), glow},
  );
  g.bezier(
    [cx, cy + h * 0.46],
    [cx - w * 0.38, cy + h * 0.14],
    [cx - w * 0.72, cy + h * 0.24],
    [cx - w * 0.95, cy + h * 0.34],
    color,
    {st: 2.1, a: clamp(a * 0.9), glow: glow * 0.6},
  );
  g.bezier(
    [cx, cy + h * 0.46],
    [cx + w * 0.38, cy + h * 0.14],
    [cx + w * 0.72, cy + h * 0.24],
    [cx + w * 0.95, cy + h * 0.34],
    color,
    {st: 2.1, a: clamp(a * 0.9), glow: glow * 0.6},
  );
  // Outer vertical page edges & center binding spine
  g.line([cx - w * 0.95, cy - h * 0.44, cx - w * 0.95, cy + h * 0.34], color, 2.0, clamp(a * 0.88));
  g.line([cx + w * 0.95, cy - h * 0.44, cx + w * 0.95, cy + h * 0.34], color, 2.0, clamp(a * 0.88));
  g.line([cx, cy - h * 0.30, cx, cy + h * 0.46], P.white, 1.8, clamp(a * 0.82), false, false, false, glow * 0.5);
}

/** Crisp 3B1B triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {
    w = 30,
    h = 24,
    color = P.green as string,
    fillAlpha = 0.36,
    a = 1,
    glow = 10,
  } = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY + 1],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.4, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.0, P.white, {a: clamp(a * 0.92), glow: glow * 0.7});
}

/** Crisp vector checkmark inside an optional glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.0, a = 1, glow = 10, ring = true}: {st?: number; a?: number; glow?: number; ring?: boolean} = {},
): void {
  if (a <= 0.008) return;
  if (ring) {
    drawRing(g, cx, cy, r, color, {st: 2.2, a: clamp(a * 0.9), glow});
  }
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Smooth diagonal cancellation slash growing from (x0, y0) to (x1, y1). */
function drawSlashCancel(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color = P.coral as string,
  {t = 1, st = 3.6, a = 1, glow = 10}: {t?: number; st?: number; a?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const ex = mix(x0, x1, u);
  const ey = mix(y0, y1, u);
  g.line([x0, y0, ex, ey], color, st, clamp(a), false, true, false, glow);
}

/** Minimalist geometric lock emblem (arched shackle + chamfered hexagon body, ZERO g.rect()). */
function drawLockGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  // Arched shackle
  const shackle = arcPts(cx, cy - r * 0.25, r * 0.46, r * 0.52, Math.PI, Math.PI * 2, 20);
  g.path(shackle, color, 2.6, clamp(a), false, false, glow * 0.8);
  g.line([cx - r * 0.46, cy - r * 0.25, cx - r * 0.46, cy + r * 0.02], color, 2.6, clamp(a));
  g.line([cx + r * 0.46, cy - r * 0.25, cx + r * 0.46, cy + r * 0.02], color, 2.6, clamp(a));
  // Chamfered shield body via g.poly
  const body: Point[] = [
    [cx - r * 0.66, cy + r * 0.02],
    [cx + r * 0.66, cy + r * 0.02],
    [cx + r * 0.74, cy + r * 0.16],
    [cx + r * 0.74, cy + r * 0.86],
    [cx + r * 0.58, cy + r * 1.0],
    [cx - r * 0.58, cy + r * 1.0],
    [cx - r * 0.74, cy + r * 0.86],
    [cx - r * 0.74, cy + r * 0.16],
  ];
  g.poly(body, {fill: color, fillAlpha: 0.24, line: color, st: 2.2, a: clamp(a), glow, main: true});
  drawGlowDot(g, cx, cy + r * 0.50, r * 0.16, P.white, {a: clamp(a * 0.92), glow: glow * 0.6});
}

// ============================================================================
// ACT 5 SCENES (s33..s40) — Weekend Bookstore Spree, 3 Pillars, cinema3d #4,
// Random-Sum Mean E[Y] = E[N]E[X], and Tsitsiklis's Harvard Friends Teaser
// ============================================================================

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s33: The Weekend Bookstore Spree — Summing a Random Number of RVs
  // frames=3721, speechFrames=3682, holdFrames=0, maxAnimFinish<=3667
  // =========================================================================
  s33_bookstore_spree_story: (g, b) => {
    const intro = b.intro(0.5);
    const tLoveProb = onAt(b, 410, 66); // SEG 02: "deeply in love with probability[410..503]"
    const tStreet = onAt(b, 581, 84); // SEG 03: "over the weekend you visit bookstores[581..800]"
    const tUnknownN = onAt(b, 898, 72); // SEG 04: "do not even know how many bookstores[898..1043]"
    const tDefN = onAt(b, 1127, 72); // SEG 05: "Let capital N be the number of stores[1127..1457]"
    const tPmfN = onAt(b, 1268, 78); // SEG 05: "nonnegative integer RV with known distribution[1268..1457]"
    const tSpendXi = onAt(b, 1524, 84); // SEG 06: "Inside each bookstore i you spend X_i[1524..1776]"
    const tTotalY = onAt(b, 1927, 84); // SEG 07: "total weekend bill is capital Y = X_1 + ... + X_N[1927..2233]"
    const tZeroCase = windowAt(b, 2287, 2565, 48, 48); // SEG 08: "If N turns out to be zero ... Y is zero[2287..2524]"
    const tSigmaSwap = onAt(b, 2653, 72); // SEG 09: "glowing twist perched atop that summation[2653..2818]"
    const tRandXi = onAt(b, 2920, 72); // SEG 10: "every term X_i random[2920..3020]"
    const tRandN = onAt(b, 3061, 84); // SEG 10: "very number of terms capital N is itself random[3061..3254]"
    const tGoal = onAt(b, 3331, 78); // SEG 11: "exact mean and variance ... Section 4.5[3331..3667]"

    const [hdr1Out, hdr2In] = phaseSwap(tStreet);
    const [sumExpOut, sumSigIn] = phaseSwap(tSigmaSwap);

    // ---- Top Header (NO early formula spoilers!) ----
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Section 4.5  ·  An MIT Probability Story', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'The Weekend Bookstore Spree', 960, 56, 35, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // Subtle opening emblem before bookstore street opens (exits cleanly via hdr1Out)
    if (intro > 0.005 && hdr1Out > 0.005) {
      const aOpen = intro * hdr1Out;
      drawRing(g, 960, 390, 128, P.cyan, {st: 2.0, a: aOpen * 0.42, glow: 8, segs: 56});
      drawOpenBook(g, 960, 386, 68, P.gold, {a: aOpen, glow: 14, fillAlpha: 0.24});
      safeText(g, 'Bertsekas & Tsitsiklis  ·  § 4.5', 960, 578, 25, 'anchor', {
        color: P.gloss,
        a: aOpen * 0.92,
        weight: 700,
      });
      if (tLoveProb > 0.005) {
        safeText(g, 'Probability Books Around Town', 960, 632, 26, 'anchor', {
          color: P.cyan,
          a: ease(tLoveProb) * hdr1Out,
          weight: 700,
        });
      }
    }

    // ---- LEFT/CENTER HERO STAGE: Living Bookstore Promenade + 1:1 Proportional Spend Bars ----
    const storeXs = [210, 415, 620, 825, 1030];
    const storeYs = [224, 198, 188, 198, 224];
    // Exact 1:1 dollar amounts ($80, $135, $65, $120, $95); scale = 1.12 px / dollar
    const baseSpends = [80, 135, 65, 120, 95];
    const shiftedSpends = [105, 75, 140, 85, 110];
    const pxPerDollar = 1.10;
    const barBaseY = 548;

    const uZero = ease(tZeroCase);
    const uFlex = ease(tRandN);

    if (tStreet > 0.005) {
      const aSt = ease(tStreet);
      // Sweeping glowing street promenade arc connecting bookstores
      g.bezier([130, 262], [410, 206], [830, 206], [1110, 262], P.gold, {
        st: 2.4,
        a: aSt * 0.55,
        t: tStreet,
        glow: 8,
      });

      // Baseline for individual store spending bars
      if (tSpendXi > 0.005) {
        g.line([135, barBaseY, 1115, barBaseY], P.gloss, 2.0, ease(tSpendXi) * 0.85);
      }

      // Draw each of the 5 bookstore stations smoothly (no topology pops!)
      let totalActiveSpend = 0;
      const activeBarTops: {x: number; topY: number; val: number; a: number}[] = [];

      for (let i = 0; i < 5; i++) {
        const sx = storeXs[i];
        const sy = storeYs[i];
        const stProg = ease(clamp(tStreet * 1.45 - i * 0.11));
        if (stProg <= 0.01) continue;

        // Store 5 starts uncertain/dim until N flexes up to 5 at SEG 10!
        const isFifth = i === 4;
        const activeWeight = isFifth
          ? mix(0.26, 1.0, uFlex) * (1 - uZero)
          : mix(1.0, 0.18, uZero);

        // Glowing open-book storefront icon
        drawOpenBook(g, sx, sy, 32, P.gold, {
          a: stProg * (0.28 + 0.72 * activeWeight),
          glow: 10 * activeWeight,
          fillAlpha: 0.22 * activeWeight,
        });

        // Subtle dashed uncertainty ring around stores 4 & 5 during SEG 04 ("how many bookstores?")
        const uncA = ease(tUnknownN) * offAt(b, 1500, 48);
        if (i >= 3 && uncA > 0.01) {
          drawRing(g, sx, sy, 44, P.gold, {st: 1.8, a: uncA * 0.72, glow: 8});
          g.tex(`\\textcolor{${P.gold}}{?}`, sx, sy - 54, 24, 'formula', {a: uncA, glow: 8});
        }

        // Exact proportional cyan spending bar X_i rising smoothly beneath store i
        if (tSpendXi > 0.005) {
          const barIntro = ease(clamp(tSpendXi * 1.45 - i * 0.10));
          const dollarVal = mix(baseSpends[i], shiftedSpends[i], uFlex);
          const barPresence = isFifth ? uFlex * (1 - uZero) : barIntro * (1 - uZero);
          const curH = dollarVal * pxPerDollar * barPresence;
          totalActiveSpend += dollarVal * barPresence;

          const bw = 56;
          if (curH > 1.5) {
            drawQuadBand(g, sx - bw * 0.5, barBaseY - curH, sx + bw * 0.5, barBaseY, {
              fill: P.cyan,
              fill2: P.blue,
              fillAlpha: 0.36,
              line: P.cyan,
              st: 2.2,
              a: barPresence,
              glow: 8 + 6 * ease(tRandXi),
              main: true,
            });
            activeBarTops.push({x: sx, topY: barBaseY - curH, val: dollarVal, a: barPresence});
          }

          // Store variable label X_1 .. X_N cleanly below baseline (y = 578)
          const lblA = isFifth ? uFlex * (1 - uZero) : barIntro * (1 - uZero * 0.65);
          if (lblA > 0.01) {
            const sym = i < 4 ? `X_${i + 1}` : `X_5`;
            g.tex(`\\textcolor{${P.cyan}}{${sym}}`, sx, barBaseY + 30, 24, 'formula', {
              a: lblA,
              glow: 6,
            });
          }
        }
      }

      // Dynamic golden count brace spanning active stores above promenade (f=1127+)
      if (tDefN > 0.005) {
        const aBrace = ease(tDefN) * (1 - uZero);
        if (aBrace > 0.01) {
          const rightEnd = mix(storeXs[3] + 34, storeXs[4] + 34, uFlex);
          drawBrace(g, storeXs[0] - 34, rightEnd, 146, {
            dir: 'up',
            depth: 16,
            color: P.gold,
            st: 2.2,
            a: aBrace,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.gold}}{N}\\;\\text{Stores Visited}`, (storeXs[0] + rightEnd) * 0.5, 114, 24, 'formula', {
            color: P.gold,
            a: aBrace,
            glow: 8,
          });
        }
      }

      // ---- TOP-RIGHT MINI PMF OF RANDOM STORE COUNT N (x = 1265..1825, y = 136..292) ----
      if (tDefN > 0.005) {
        const aN = ease(tDefN);
        const axPmf = createAxes2D({
          x0: 1295,
          x1: 1805,
          y0: 274,
          y1: 146,
          xRange: [-0.45, 5.55],
          yRange: [0, 0.34],
        });
        g.line([axPmf.x0, axPmf.y0, axPmf.x1 + 14, axPmf.y0], P.gloss, 2.0, aN * 0.85, true, false);
        g.line([axPmf.x0, axPmf.y0, axPmf.x0, axPmf.y1 - 12], P.gloss, 2.0, aN * 0.85, true, false);
        g.tex(`\\textcolor{${P.gold}}{p_N(n)}`, axPmf.x0 + 38, axPmf.y1 - 24, 22, 'formula', {a: aN, glow: 6});
        safeText(g, 'Known Distribution', 1650, 122, 20, 'gloss', {color: P.gloss, a: ease(tPmfN) * 0.9});

        const [flex4Out, flex5In] = crossfade(tRandN);
        STORE_PMF_N.forEach((prob, n) => {
          const grow = ease(clamp(tPmfN * 1.4 - n * 0.08));
          const goldAmt =
            n === 0
              ? uZero
              : n === 4
                ? flex4Out * (1 - uZero)
                : n === 5
                  ? flex5In * (1 - uZero)
                  : 0;
          const baseAmt = 1 - goldAmt;
          if (baseAmt > 0.01) {
            drawStem(g, axPmf, n, prob, P.lightCyan, {
              a: aN * baseAmt * 0.72,
              st: 3.6,
              dotR: 5.5,
              grow: Math.max(0.01, grow),
              glow: 4,
            });
          }
          if (goldAmt > 0.01) {
            drawStem(g, axPmf, n, prob, P.gold, {
              a: aN * goldAmt * 0.98,
              st: 4.8,
              dotR: 7.0,
              grow: Math.max(0.01, grow),
              glow: 12,
              ringColor: n === 0 ? P.gold : undefined,
            });
          }
          if (n === 0) {
            if (1 - uZero > 0.01) {
              g.tex(`0`, axPmf.px(n), axPmf.y0 + 24, 20, 'formula', {color: P.gloss, a: aN * 0.9 * (1 - uZero)});
            }
            if (uZero > 0.01) {
              g.tex(`0`, axPmf.px(n), axPmf.y0 + 24, 20, 'formula', {color: P.gold, a: aN * uZero, glow: 8});
            }
          } else {
            g.tex(`${n}`, axPmf.px(n), axPmf.y0 + 24, 20, 'formula', {color: P.gloss, a: aN * 0.9});
          }
        });
      }

      // ---- MID-RIGHT CUMULATIVE TOTAL SPENDING METER Y (1:1 exact stacked sum!) ----
      if (tTotalY > 0.005) {
        const aY = ease(tTotalY);
        const mx0 = 1365;
        const mx1 = 1755;
        const mBot = barBaseY;
        const mScale = 0.29; // exact 1:1 px per dollar for total bar (max $515 -> 149px tall, y=399..548!)

        g.line([mx0 - 24, mBot, mx1 + 24, mBot], P.gloss, 2.0, aY * 0.85);
        safeText(g, 'Total Weekend Bill', (mx0 + mx1) * 0.5, mBot + 32, 22, 'anchor', {
          color: P.gold,
          a: aY,
          weight: 700,
        });

        // Stacked exact 1:1 segments matching active bars X_1..X_N
        let accY = mBot;
        activeBarTops.forEach((bt, idx) => {
          const segH = bt.val * mScale * bt.a;
          if (segH > 1.0) {
            const segCol = idx % 2 === 0 ? P.gold : P.cyan;
            drawQuadBand(g, mx0 + 95, accY - segH, mx1 - 95, accY, {
              fill: segCol,
              fillAlpha: 0.34,
              line: segCol,
              st: 1.8,
              a: aY * bt.a,
              glow: 6,
              main: true,
            });
            // Graceful golden Bezier stream pouring from store bar into cumulative meter
            g.bezier(
              [bt.x, bt.topY - 4],
              [mix(bt.x, mx0 + 95, 0.45), Math.min(bt.topY - 38, 360)],
              [mix(bt.x, mx0 + 95, 0.78), accY - segH * 0.5 - 24],
              [mx0 + 92, accY - segH * 0.5],
              P.gold,
              {st: 1.8, a: aY * bt.a * 0.48, t: tTotalY, glow: 5},
            );
            accY -= segH;
          }
        });

        // Exact Y readout floating cleanly above cumulative stack
        const yDollar = Math.round(totalActiveSpend);
        g.tex(
          `\\textcolor{${P.gold}}{Y = \\$${yDollar}}`,
          (mx0 + mx1) * 0.5,
          Math.min(mBot - 28, accY - 22),
          28,
          'formula',
          {a: aY, glow: 10},
        );

        // Stay-home boundary highlight (SEG 08: N = 0 => Y = 0)
        if (uZero > 0.01) {
          g.tex(`\\textcolor{${P.gold}}{N = 0} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{Y = 0}`, 620, 420, 38, 'formula', {
            color: P.white,
            a: uZero,
            glow: 12,
          });
          safeText(g, 'Stay Home  ·  Zero Spending', 620, 476, 24, 'anchor', {
            color: P.gloss,
            a: uZero * 0.92,
            weight: 700,
          });
        }
      }
    }

    // ---- LOWER HERO FORMULA BAND (y = 635..845 << 885) ----
    if (tTotalY > 0.005) {
      g.line([210, 616, 1710, 616], P.axis, 1.3, ease(tTotalY) * 0.48);

      // Phase A: Expanded random sum Y = X_1 + X_2 + ... + X_N (SEG 07..08)
      if (sumExpOut > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.cyan}}{X_1 + X_2 + \\dots + X_{\\textcolor{${P.gold}}{N}}}`,
          960,
          694,
          44,
          'formula',
          {color: P.white, a: clamp(tTotalY * 1.4) * sumExpOut, write: tTotalY, glow: 10},
        );
      }

      // Phase B: Compact sigma form with radiant halo around uppercase N (SEG 09..11)
      if (sumSigIn > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} \\;=\\; \\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i}`,
          960,
          696,
          48,
          'formula',
          {color: P.white, a: sumSigIn, glow: 12},
        );
        // Radiant golden spotlight ring perched symmetrically atop uppercase N!
        drawRing(g, 996, 642, 23, P.gold, {st: 2.4, a: sumSigIn * 0.92, glow: 14});

        // SEG 10: Flanking double-layered randomness callouts (strictly clear of '=' and Sigma!)
        if (tRandXi > 0.005) {
          const aRx = ease(tRandXi);
          drawCalloutArc(g, [1262, 704], [1104, 698], {
            bend: -0.14,
            color: P.cyan,
            st: 2.2,
            a: aRx * 0.9,
            t: tRandXi,
            glow: 8,
          });
          safeText(g, 'Random Summands', 1435, 692, 25, 'anchor', {color: P.cyan, a: aRx, weight: 700});
          g.tex(`\\textcolor{${P.cyan}}{X_1, X_2, \\dots}`, 1435, 734, 24, 'formula', {a: aRx * 0.92});
        }
        if (tRandN > 0.005) {
          const aRn = ease(tRandN);
          drawCalloutArc(g, [676, 668], [966, 642], {
            bend: -0.18,
            color: P.gold,
            st: 2.2,
            a: aRn * 0.92,
            t: tRandN,
            glow: 10,
          });
          safeText(g, 'Random Term Count', 485, 678, 25, 'anchor', {color: P.gold, a: aRn, weight: 700});
          g.tex(`\\textcolor{${P.gold}}{N \\in \\{0, 1, 2, \\dots\\}}`, 485, 722, 23, 'formula', {a: aRn * 0.92});
        }
      }
    }

    // SEG 11: Centerpiece Section 4.5 Goal at y = 816 << 885
    if (tGoal > 0.005) {
      g.tex(
        `\\text{Section 4.5 Goal:}\\quad \\textcolor{${P.green}}{\\mathbb{E}[Y]} \\quad\\text{and}\\quad \\textcolor{${P.purple}}{\\operatorname{var}(Y)}`,
        960,
        816,
        32,
        'formula',
        {color: P.white, a: clamp(tGoal * 1.4), write: tGoal, glow: 10},
      );
    }
  },

  // =========================================================================
  // s34: Brand-New Person Every Store — Three Independence Pillars
  // frames=3781, speechFrames=3742, holdFrames=0, maxAnimFinish<=3727
  // =========================================================================
  s34_three_independence_pillars: (g, b) => {
    const intro = b.intro(0.5);
    const tModelY = onAt(b, 89, 66); // SEG 01: "formula for Y ... exact model assumptions[89..318]"
    const tWipe = onAt(b, 433, 84); // SEG 02: "bookstore ... mind wipes clean[433..619]"
    const tFresh = onAt(b, 698, 72); // SEG 03: "brand new person ... without caring[698..966]"
    const tNoPast = onAt(b, 818, 66); // SEG 03: "how much you bought before[818..883]"
    const tNoFuture = onAt(b, 905, 66); // SEG 03: "how many stores remain[905..966]"
    const tPillarsSwap = onAt(b, 1078, 76); // SEG 04: "rests on three crisp independence pillars[1078..1240]"
    const tP1 = onAt(b, 1354, 72); // SEG 05: "Pillar one ... X_i share identical distribution[1354..1603]"
    const tP1Merge = onAt(b, 1514, 84); // curves glide smoothly together into one identical shape!
    const tP1Moments = onAt(b, 1686, 72); // SEG 06: "common mean E[X] and common variance var(X)[1686..1877]"
    const tP2 = onAt(b, 1952, 72); // SEG 07: "Pillar two ... mutually independent[1952..2218]"
    const tP2Blades = onAt(b, 2092, 72); // emerald symmetry blades lock between stores
    const tP3 = onAt(b, 2286, 72); // SEG 08: "Pillar three ... N independent of every X_i[2286..2683]"
    const tP3Shield = onAt(b, 2543, 72); // decoupling shield locks N _|_ X_i
    const tForbid = onAt(b, 2734, 66); // SEG 09: "forbids stopping early ... emptied wallet[2734..2910]"
    const tLockAll = onAt(b, 2987, 72); // SEG 10: "all three pillars locked ... derive E[Y] and var(Y)[2987..3284]"
    const tAppsSwap = onAt(b, 3348, 72); // SEG 11: "exact structure also models[3348..3724]"
    const tApp1 = onAt(b, 3436, 66); // "insurance claims[3436]"
    const tApp2 = onAt(b, 3530, 66); // "queueing traffic[3530]"
    const tApp3 = onAt(b, 3588, 66); // "server requests arriving in random batches[3588..3703]" (finishes 3654 <= 3727!)

    const [prologueOut, pillarsIn] = phaseSwap(tPillarsSwap);
    const [forbidOut, lockedIn] = phaseSwap(tLockAll);
    const [deriveOut, appsIn] = phaseSwap(tAppsSwap);

    // ---- Top Header ----
    if (intro > 0.005 && prologueOut > 0.005) {
      safeText(g, 'Exact Model Assumptions', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: intro * prologueOut,
        weight: 700,
      });
    }
    if (pillarsIn > 0.005) {
      safeText(g, 'Three Crisp Independence Pillars', 960, 56, 35, 'anchor', {
        color: P.gold,
        a: pillarsIn,
        weight: 700,
      });
    }

    // ---- PROLOGUE (f = 0..1120): Brand-New Person Entering Every Store ----
    if (prologueOut > 0.005) {
      if (tModelY > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} = \\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i}`,
          960,
          142,
          36,
          'formula',
          {color: P.white, a: clamp(tModelY * 1.4) * prologueOut, write: tModelY, glow: 8},
        );
      }

      if (tWipe > 0.005) {
        const aW = ease(tWipe) * prologueOut;
        const pXs = [400, 960, 1520];
        const py = 420;
        // Three minimalist bookstore portals
        pXs.forEach((px, idx) => {
          const isMid = idx === 1;
          drawRing(g, px, py, 96, isMid ? P.cyan : P.blue, {st: 2.2, a: aW * (isMid ? 0.8 : 0.45), glow: isMid ? 10 : 4});
          drawOpenBook(g, px, py - 8, 42, isMid ? P.gold : P.gloss, {a: aW * (isMid ? 0.96 : 0.6), glow: isMid ? 10 : 4});
          g.tex(`\\textcolor{${P.cyan}}{X_${idx + 1}}`, px, py + 126, 26, 'formula', {a: aW * 0.9});
        });

        // Translucent vertical "memory wipe" shimmer plane between Store 1 and Store 2
        const wipeX = 680;
        g.line([wipeX, 276, wipeX, 560], P.green, 3.0, aW * 0.85, false, false, true, 12);
        safeText(g, 'Memory Wiped Clean', wipeX, 244, 22, 'anchor', {color: P.green, a: aW, weight: 700});

        // Glowing traveler arc crossing the wipe plane cleanly into Store 2
        const travelU = ease(onAt(b, 468, 170));
        const dotX = mix(465, 895, travelU);
        const dotY = py - 56 * Math.sin(travelU * Math.PI);
        drawGlowDot(g, dotX, dotY, 9.0, P.gold, {a: aW, glow: 14});
        drawRing(g, dotX, dotY, 17, P.gold, {st: 2.0, a: aW * 0.78, glow: 8});

        if (tFresh > 0.005) {
          safeText(g, 'Brand-New Person Every Store', 960, 626, 30, 'anchor', {
            color: P.white,
            a: ease(tFresh) * prologueOut,
            weight: 700,
          });
        }

        // Crossed-out past/future dependencies (SEG 03)
        if (tNoPast > 0.005) {
          const aNp = ease(tNoPast) * prologueOut;
          drawCalloutArc(g, [500, 488], [856, 488], {
            bend: 0.28,
            color: P.coral,
            st: 2.4,
            a: aNp * 0.72,
            t: tNoPast,
            dashed: true,
            arrow: false,
            glow: 6,
          });
          drawCross(g, 678, 558, 14, P.coral, {st: 3.0, a: aNp, glow: 8});
          safeText(g, 'Ignores Past Spending', 678, 706, 22, 'gloss', {color: P.coral, a: aNp});
        }
        if (tNoFuture > 0.005) {
          const aNf = ease(tNoFuture) * prologueOut;
          drawCalloutArc(g, [1420, 488], [1064, 488], {
            bend: -0.28,
            color: P.coral,
            st: 2.4,
            a: aNf * 0.72,
            t: tNoFuture,
            dashed: true,
            arrow: false,
            glow: 6,
          });
          drawCross(g, 1242, 558, 14, P.coral, {st: 3.0, a: aNf, glow: 8});
          safeText(g, 'Ignores Remaining Stores', 1242, 706, 22, 'gloss', {color: P.coral, a: aNf});
        }
      }
    }

    // ---- MAIN STAGE: Three Living Independence Sanctuaries (ZERO boxes!) ----
    if (pillarsIn > 0.005) {
      // Harmonic golden connectors linking all three locked pillars at SEG 10
      if (tLockAll > 0.005) {
        const aL = ease(tLockAll) * pillarsIn;
        drawCalloutArc(g, [488, 344], [832, 344], {
          bend: -0.18,
          color: P.gold,
          st: 2.4,
          a: aL * 0.85,
          t: tLockAll,
          arrow: false,
          glow: 10,
        });
        drawCalloutArc(g, [1088, 344], [1432, 344], {
          bend: -0.18,
          color: P.gold,
          st: 2.4,
          a: aL * 0.85,
          t: tLockAll,
          arrow: false,
          glow: 10,
        });
      }

      // ---- PILLAR 1 (Left, cx = 360): Identical Distributions ----
      if (tP1 > 0.005) {
        const a1 = ease(tP1) * pillarsIn;
        const cx = 360;
        const cy = 344;
        drawRing(g, cx, cy, 126, P.cyan, {st: 2.2, a: a1 * 0.48, glow: 8, segs: 56});
        safeText(g, 'Pillar 1  ·  Identical Distribution', cx, 166, 24, 'anchor', {
          color: P.cyan,
          a: a1,
          weight: 700,
        });

        // Three store spending curves smoothly gliding together until identical!
        const ax1 = createAxes2D({
          x0: cx - 96,
          x1: cx + 96,
          y0: cy + 56,
          y1: cy - 64,
          xRange: [-2.8, 2.8],
          yRange: [0, 0.56],
        });
        g.line([ax1.x0, ax1.y0, ax1.x1, ax1.y0], P.axis, 1.8, a1 * 0.78);
        const uM = ease(tP1Merge);
        const offsets = [mix(-0.85, 0, uM), 0, mix(0.85, 0, uM)];
        const cols = [P.blue, P.cyan, P.lightCyan];
        offsets.forEach((mu, idx) => {
          const fn = (x: number) => normalPdf(x, mu, 0.82);
          drawAreaUnder(g, ax1, fn, -2.6, 2.6, cols[idx], {
            fillAlpha: idx === 1 ? 0.24 : 0.14 * (1 - 0.5 * uM),
            a: a1,
            steps: 44,
            lineColor: cols[idx],
            st: idx === 1 ? 3.2 : 2.2,
            glow: idx === 1 ? 10 : 4,
          });
        });
        // Common emerald mean line once curves align
        if (tP1Moments > 0.005) {
          const aMo = ease(tP1Moments);
          const mx = ax1.px(0);
          g.line([mx, ax1.py(0.50), mx, ax1.y0], P.green, 2.2, aMo * 0.85, false, false, true);
          drawFulcrum(g, mx, ax1.y0, {w: 18, h: 14, color: P.green, a: aMo, glow: 8});
        }

        g.tex(`\\textcolor{${P.cyan}}{X_1, X_2, \\dots}\\;\\text{share one law}`, cx, 524, 25, 'formula', {
          color: P.white,
          a: clamp(tP1 * 1.4) * pillarsIn,
          write: tP1,
          glow: 8,
        });
        if (tP1Moments > 0.005) {
          g.tex(
            `\\mathbb{E}[X_i] = \\textcolor{${P.cyan}}{\\mathbb{E}[X]}, \\quad \\operatorname{var}(X_i) = \\textcolor{${P.purple}}{\\operatorname{var}(X)}`,
            cx,
            590,
            23,
            'formula',
            {color: P.white, a: clamp(tP1Moments * 1.4) * pillarsIn, write: tP1Moments, glow: 8},
          );
        }
        if (lockedIn > 0.005) {
          drawCheckMark(g, cx, 650, 17, P.green, {a: lockedIn, glow: 10});
        }
      }

      // ---- PILLAR 2 (Center, cx = 960): Mutual Independence ----
      if (tP2 > 0.005) {
        const a2 = ease(tP2) * pillarsIn;
        const cx = 960;
        const cy = 344;
        drawRing(g, cx, cy, 126, P.purple, {st: 2.2, a: a2 * 0.48, glow: 8, segs: 56});
        safeText(g, 'Pillar 2  ·  Mutual Independence', cx, 166, 24, 'anchor', {
          color: P.purple,
          a: a2,
          weight: 700,
        });

        // Three store orbs separated cleanly by glowing emerald symmetry dividers
        const orbXs = [cx - 78, cx, cx + 78];
        orbXs.forEach((ox, idx) => {
          drawRing(g, ox, cy - 6, 24, P.cyan, {st: 2.2, a: a2 * 0.9, glow: 8});
          drawOpenBook(g, ox, cy - 8, 15, P.gold, {a: a2 * 0.92, glow: 6, fillAlpha: 0.25});
          g.tex(`\\textcolor{${P.cyan}}{X_${idx + 1}}`, ox, cy + 44, 22, 'formula', {a: a2 * 0.92});
        });
        if (tP2Blades > 0.005) {
          const aB = ease(tP2Blades);
          const halfH = 62 * aB;
          g.line([cx - 39, cy - 6 - halfH, cx - 39, cy - 6 + halfH], P.green, 3.0, aB * 0.92, false, true, false, 12);
          g.line([cx + 39, cy - 6 - halfH, cx + 39, cy - 6 + halfH], P.green, 3.0, aB * 0.92, false, true, false, 12);
        }

        g.tex(
          `\\textcolor{${P.cyan}}{X_1} \\perp \\textcolor{${P.cyan}}{X_2} \\perp \\textcolor{${P.cyan}}{X_3} \\perp \\dots`,
          cx,
          524,
          28,
          'formula',
          {color: P.white, a: clamp(tP2 * 1.4) * pillarsIn, write: tP2, glow: 8},
        );
        safeText(g, 'Independent Store to Store', cx, 590, 22, 'gloss', {color: P.gloss, a: a2 * 0.92});
        if (lockedIn > 0.005) {
          drawCheckMark(g, cx, 650, 17, P.green, {a: lockedIn, glow: 10});
        }
      }

      // ---- PILLAR 3 (Right, cx = 1560): Count Independence N _|_ {X_i} ----
      if (tP3 > 0.005) {
        const a3 = ease(tP3) * pillarsIn;
        const cx = 1560;
        const cy = 344;
        drawRing(g, cx, cy, 126, P.gold, {st: 2.2, a: a3 * 0.48, glow: 8, segs: 56});
        safeText(g, 'Pillar 3  ·  Count Independence', cx, 166, 24, 'anchor', {
          color: P.gold,
          a: a3,
          weight: 700,
        });

        // Left half: golden discrete N stems; Right half: cyan X_i bell; Center: bold emerald shield!
        const axN = createAxes2D({
          x0: cx - 96,
          x1: cx - 18,
          y0: cy + 44,
          y1: cy - 48,
          xRange: [0, 3],
          yRange: [0, 1],
        });
        g.line([axN.x0, axN.y0, axN.x1, axN.y0], P.axis, 1.5, a3 * 0.72);
        [0.45, 0.88, 0.62, 0.30].forEach((h, k) => {
          drawStem(g, axN, k, h, P.gold, {a: a3 * 0.94, st: 3.2, dotR: 4.4, glow: 8});
        });
        g.tex(`\\textcolor{${P.gold}}{N}`, cx - 56, cy - 68, 24, 'formula', {a: a3, glow: 8});

        const axX = createAxes2D({
          x0: cx + 18,
          x1: cx + 96,
          y0: cy + 44,
          y1: cy - 48,
          xRange: [-2.4, 2.4],
          yRange: [0, 0.56],
        });
        g.line([axX.x0, axX.y0, axX.x1, axX.y0], P.axis, 1.5, a3 * 0.72);
        drawAreaUnder(g, axX, (x) => normalPdf(x, 0, 0.82), -2.3, 2.3, P.cyan, {
          fillAlpha: 0.26,
          a: a3,
          steps: 32,
          lineColor: P.cyan,
          st: 2.6,
        });
        g.tex(`\\textcolor{${P.cyan}}{X_i}`, cx + 58, cy - 68, 24, 'formula', {a: a3, glow: 8});

        // Bold emerald decoupling shield separating N from {X_i}
        if (tP3Shield > 0.005) {
          const aSh = ease(tP3Shield);
          const hh = 76 * aSh;
          g.line([cx - 3, cy - hh, cx - 3, cy + hh], P.green, 2.6, aSh * 0.95, false, true, false, 12);
          g.line([cx + 3, cy - hh, cx + 3, cy + hh], P.green, 2.6, aSh * 0.95, false, true, false, 12);
        }

        g.tex(
          `\\textcolor{${P.gold}}{N} \\perp \\{\\textcolor{${P.cyan}}{X_1, X_2, X_3, \\dots}\\}`,
          cx,
          524,
          28,
          'formula',
          {color: P.white, a: clamp(tP3 * 1.4) * pillarsIn, write: tP3, glow: 10},
        );

        // SEG 09: Forbids stopping early because store 1 emptied your wallet (phaseSwaps cleanly into Lock check!)
        if (tForbid > 0.005 && forbidOut > 0.005) {
          const aF = ease(tForbid) * forbidOut;
          drawCalloutArc(g, [cx + 58, cy + 56], [cx - 58, cy + 56], {
            bend: -0.34,
            color: P.coral,
            st: 2.4,
            a: aF * 0.85,
            t: tForbid,
            dashed: true,
            arrow: false,
            glow: 8,
          });
          drawCross(g, cx, cy + 86, 12, P.coral, {st: 2.8, a: aF, glow: 8});
          safeText(g, 'No Stopping Early if Wallet Empties', cx, 594, 21, 'gloss', {
            color: P.coral,
            a: aF,
            weight: 700,
          });
        }
        if (lockedIn > 0.005) {
          safeText(g, 'Store Count Decoupled from Spending', cx, 590, 21, 'gloss', {
            color: P.green,
            a: lockedIn * 0.94,
          });
          drawCheckMark(g, cx, 650, 17, P.green, {a: lockedIn, glow: 10});
        }
      }

      // ---- LOWER GENERALITY & REAL-WORLD APPLICATIONS BAND (y = 716..844 << 885) ----
      if (tLockAll > 0.005) {
        g.line([180, 706, 1740, 706], P.gold, 1.5, ease(tLockAll) * 0.56, false, false, false, 6);

        if (deriveOut > 0.005) {
          g.tex(
            `\\text{All Three Pillars Locked}\\;\\Longrightarrow\\;\\text{General }\\textcolor{${P.green}}{\\mathbb{E}[Y]}\\text{ and }\\textcolor{${P.purple}}{\\operatorname{var}(Y)}`,
            960,
            780,
            32,
            'formula',
            {color: P.white, a: clamp(tLockAll * 1.4) * deriveOut, write: tLockAll, glow: 10},
          );
        }

        if (appsIn > 0.005) {
          safeText(g, 'Universal Random-Batch Structure', 960, 742, 22, 'gloss', {
            color: P.gold,
            a: appsIn * 0.92,
            weight: 700,
          });

          // Three minimalist real-world beacons spaced cleanly at x = 390, 960, 1530, y = 806
          if (tApp1 > 0.005) {
            const aA1 = ease(tApp1) * appsIn;
            drawGlowDot(g, 248, 806, 6.5, P.cyan, {a: aA1, glow: 10});
            safeText(g, 'Insurance Claims', 392, 806, 25, 'anchor', {color: P.white, a: aA1, weight: 700});
          }
          if (tApp2 > 0.005) {
            const aA2 = ease(tApp2) * appsIn;
            drawGlowDot(g, 816, 806, 6.5, P.green, {a: aA2, glow: 10});
            safeText(g, 'Queueing Traffic', 960, 806, 25, 'anchor', {color: P.white, a: aA2, weight: 700});
          }
          if (tApp3 > 0.005) {
            const aA3 = ease(tApp3) * appsIn;
            drawGlowDot(g, 1344, 806, 6.5, P.purple, {a: aA3, glow: 10});
            safeText(g, 'Server Request Batches', 1530, 806, 25, 'anchor', {color: P.white, a: aA3, weight: 700});
          }
        }
      }
    }
  },

  // =========================================================================
  // s35: Why Ordinary Fixed-Sum Linearity Fails — cinema3d STAGE #4!
  // frames=3988, speechFrames=3949, holdFrames=0, maxAnimFinish<=3934
  // =========================================================================
  s35_why_fixed_linearity_fails: (g, b) => {
    const intro = b.intro(0.5);
    // Phase 1 beats (f=0..2035)
    const tGoalEy = onAt(b, 191, 68); // SEG 01: "E of Y when Y sums up to random N[191..422]"
    const tNaiveLin = onAt(b, 551, 72); // SEG 02: "linearity of expectation[551..805]"
    const tHoldOn = onAt(b, 872, 66); // SEG 03: "Hold on cautions Tsitsiklis[872..1120]"
    const tFixedThm = onAt(b, 1187, 78); // SEG 04: "E[X+Y+Z] = E[X]+E[Y]+E[Z] fixed terms[1187..1620]"
    const tFixedTag = onAt(b, 1519, 66); // "strictly for a fixed number of terms[1519..1620]"
    const tFluctuate = onAt(b, 1687, 84); // SEG 05: "cannot list a fixed sum ... N fluctuates[1687..2003]"
    const tFluctWave = onAt(b, 1838, 120); // smooth variable-length stretch settling cleanly at 1958

    // Phase 2 handoff: cinema3d Stage #4! (f=2040..3988)
    const tStage3DSwap = onAt(b, 2040, 76); // SEG 06: "Behold our 3D branching bookstore manifold[2071..2261]"
    const tOrbit = onAt(b, 2071, 560); // silky camera yaw settle by f=2631 (0 shimmer on locked slice & finale!)
    const tFloor0 = onAt(b, 2509, 60); // SEG 07: "N equals zero[2509..2565]"
    const tFloor1 = onAt(b, 2556, 60); // "one[2566]"
    const tFloor2 = onAt(b, 2585, 60); // "two[2591]"
    const tFloor3 = onAt(b, 2602, 60); // "three[2606]"
    const tFloor4 = onAt(b, 2624, 66); // "and beyond[2628..2656]"
    const tSlicePlane = onAt(b, 2740, 84); // SEG 08: "golden slicing plane locks onto floor N = n[2740..3108]"
    const tFreezeSolid = onAt(b, 2984, 72); // "number of summands freezes solid[2984..3108]"
    const tDivide = onAt(b, 3157, 72); // SEG 09: "divide and conquer: solve inside fixed n[3157..3360]"
    const tApplyLie = onAt(b, 3407, 72); // "apply the Law of Iterated Expectations[3407..3512]"
    const tFamiliar = onAt(b, 3590, 78); // SEG 10: "Conditioning on N ... familiar territory[3590..3934]" (finishes 3668 <= 3934!)

    const [p1Out, p2In] = phaseSwap(tStage3DSwap);
    const [naiveGold, naiveCoral] = crossfade(tHoldOn);

    // ---- Top Minimalist Header ----
    if (intro > 0.005 && p1Out > 0.005) {
      safeText(g, 'Why Fixed-Sum Linearity Cannot Jump Random N', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: intro * p1Out,
        weight: 700,
      });
    }
    if (p2In > 0.005) {
      safeText(g, '3D Branching Bookstore Manifold', 960, 56, 35, 'anchor', {
        color: P.gold,
        a: p2In,
        weight: 700,
      });
    }

    // ---- PHASE 1 (f = 0..2076): Fixed Linearity vs. Fluctuating Random Limit N ----
    if (p1Out > 0.005) {
      if (tGoalEy > 0.005) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}\\!\\left[\\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i}\\right]`,
          960,
          168,
          44,
          'formula',
          {color: P.white, a: clamp(tGoalEy * 1.4) * p1Out, write: tGoalEy, glow: 10},
        );
      }

      // Tempting naive leap + Tsitsiklis's "Hold on!" coral crossfade & slash
      if (tNaiveLin > 0.005) {
        const aNv = clamp(tNaiveLin * 1.4) * p1Out;
        if (naiveGold > 0.01) {
          g.tex(
            `\\mathbb{E}[X_1 + \\dots + X_N] \\;\\stackrel{?}{=}\\; \\mathbb{E}[X_1] + \\dots + \\mathbb{E}[X_N]`,
            960,
            306,
            36,
            'formula',
            {color: P.gold, a: aNv * naiveGold, write: tNaiveLin, glow: 8},
          );
        }
        if (naiveCoral > 0.01) {
          g.tex(
            `\\mathbb{E}[X_1 + \\dots + X_N] \\;\\stackrel{?}{=}\\; \\mathbb{E}[X_1] + \\dots + \\mathbb{E}[X_N]`,
            960,
            306,
            36,
            'formula',
            {color: P.coral, a: aNv * naiveCoral, glow: 8},
          );
          drawSlashCancel(g, 908, 330, 962, 282, P.coral, {t: tHoldOn, st: 4.0, a: p1Out, glow: 12});
        }
      }

      // Lower Split Contrast: Proven Fixed-Length Sum (Left) vs. Fluctuating Variable-Length Sum (Right)
      if (tFixedThm > 0.005) {
        const aFx = ease(tFixedThm) * p1Out;
        g.line([200, 412, 1720, 412], P.axis, 1.3, aFx * 0.45);
        safeText(g, 'What We Actually Proved', 530, 466, 25, 'anchor', {
          color: P.green,
          a: aFx,
          weight: 700,
        });
        g.tex(
          `\\mathbb{E}[X + Y + Z] = \\mathbb{E}[X] + \\mathbb{E}[Y] + \\mathbb{E}[Z]`,
          530,
          554,
          30,
          'formula',
          {color: P.white, a: clamp(tFixedThm * 1.4) * p1Out, write: tFixedThm, glow: 8},
        );
        drawCheckMark(g, 530, 742, 19, P.green, {a: aFx, glow: 10});

        if (tFixedTag > 0.005) {
          const aFt = ease(tFixedTag) * p1Out;
          drawBrace(g, 248, 812, 598, {dir: 'down', depth: 16, color: P.green, st: 2.2, a: aFt, glow: 6});
          safeText(g, 'Fixed Constant Number of Terms', 530, 656, 23, 'anchor', {
            color: P.green,
            a: aFt,
            weight: 700,
          });
        }
      }

      if (tFluctuate > 0.005) {
        const aFl = ease(tFluctuate) * p1Out;
        g.line([960, 444, 960, 780], P.axis, 1.3, aFl * 0.45, false, false, true);
        safeText(g, 'Random Upper Limit Fluctuates', 1390, 466, 25, 'anchor', {
          color: P.coral,
          a: aFl,
          weight: 700,
        });

        // Visual variable-length node chain smoothly flexing in width (settles smoothly!)
        const flexU = ease(tFluctWave);
        const spanW = mix(240, 440, Math.sin(flexU * Math.PI * 1.5) * 0.5 + 0.5);
        const nodeY = 554;
        g.line([1390 - spanW * 0.5, nodeY, 1390 + spanW * 0.5, nodeY], P.coral, 2.4, aFl * 0.65, false, false, true);
        for (let k = 0; k < 5; k++) {
          const u = k / 4;
          const nx = mix(1390 - spanW * 0.5, 1390 + spanW * 0.5, u);
          const nA = k < 2 ? aFl : aFl * clamp((spanW - 180) / 180 - (k - 2) * 0.22);
          if (nA <= 0.01) continue;
          drawRing(g, nx, nodeY, 18, k === 4 ? P.gold : P.coral, {st: 2.2, a: nA, glow: 8});
          drawGlowDot(g, nx, nodeY, 6.0, k === 4 ? P.gold : P.coral, {a: nA, glow: 10});
        }
        g.tex(
          `\\mathbb{E}[X_1] + \\mathbb{E}[X_2] + \\dots + \\textcolor{${P.coral}}{?}`,
          1390,
          644,
          30,
          'formula',
          {color: P.white, a: clamp(tFluctuate * 1.4) * p1Out, write: tFluctuate, glow: 8},
        );
        drawCross(g, 1390, 742, 16, P.coral, {st: 3.4, a: aFl, glow: 10});
      }
    }

    // ---- PHASE 2: cinema3d STAGE #4 — 3D Branching Bookstore Manifold (f = 2076..3988) ----
    if (p2In > 0.005) {
      const a3 = p2In;
      const yaw = mix(-0.68, -0.52, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.43,
        dist: 9.2,
        cx: 590,
        cy: 486,
        scale: 1040,
        target: [2.45, 2.0, 0.55],
        lightDir: [0.42, -0.56, 0.71],
      });

      // Floor coordinate grid: x = Total Spend Y in [0, 5.2], y = Store Count N in [0, 4.4]
      drawGrid3D(g, cam, {
        xRange: [0, 5.2],
        yRange: [0, 4.4],
        z: 0,
        stepX: 1,
        stepY: 1,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.72,
        st: 1.15,
      });

      drawAxes3D(g, cam, {
        xRange: [0, 5.45],
        yRange: [0, 4.65],
        zRange: [0, 1.82],
        origin: [0, 0, 0],
        ticks: 5,
        color: P.gloss,
        a: a3 * 0.88,
        st: 2.0,
      });

      // 3D Axis labels (cleanly projected away from surfaces & subtitle band)
      const pAxX = cam.project([5.65, 0, 0]);
      const pAxY = cam.project([0, 4.88, 0]);
      const pAxZ = cam.project([0, 0, 2.00]);
      if (pAxX.visible) g.tex(`\\textcolor{${P.cyan}}{y}\\;(\\text{Spend})`, pAxX.x + 28, pAxX.y + 16, 21, 'formula', {color: P.gloss, a: a3});
      if (pAxY.visible) g.tex(`\\textcolor{${P.gold}}{N}\\;(\\text{Stores})`, pAxY.x - 10, pAxY.y - 22, 22, 'formula', {color: P.gloss, a: a3});
      if (pAxZ.visible) g.tex(`\\textcolor{${P.lightCyan}}{p_N(n)\\,f_{Y|N}}`, pAxZ.x - 48, pAxZ.y - 24, 20, 'formula', {a: a3});

      // Exact Gamma-sum floor definitions for N = 0, 1, 2, 3, 4 (hero locked floor is n = 3!)
      const HERO_N = 3;
      const uSlice = ease(tSlicePlane);
      const floorSpecs: readonly {
        n: number;
        tReveal: number;
        col: string;
        col2: string;
        wire: string;
        label: string;
      }[] = [
        {n: 0, tReveal: Math.max(0.32, tFloor0), col: P.gold, col2: P.orange, wire: P.yellow, label: 'N=0'},
        {n: 1, tReveal: Math.max(0.32, tFloor1), col: P.cyan, col2: P.blue, wire: P.lightCyan, label: 'N=1'},
        {n: 2, tReveal: Math.max(0.32, tFloor2), col: P.lightCyan, col2: P.purple, wire: P.cyan, label: 'N=2'},
        {n: 3, tReveal: Math.max(0.32, tFloor3), col: P.purple, col2: P.cyan, wire: P.lightCyan, label: 'N=3'},
        {n: 4, tReveal: Math.max(0.32, tFloor4), col: P.blue, col2: P.purple, wire: P.lightCyan, label: 'N=4'},
      ];

      // Glowing floor tracks along each integer store count N = 0..4 + diagonal mean ridge x = n * E[X]!
      const ridgeFloor: Vec3[] = [
        [0, 0, 0.015],
        [4.0, 4.0, 0.015],
      ];
      drawCurve3D(g, cam, ridgeFloor, P.green, {st: 2.2, a: a3 * 0.56, dashed: true, glow: 6});

      const [heroTrackBase, heroTrackGold] = crossfade(tSlicePlane);
      const [heroLblNumOut, heroLblLockIn] = phaseSwap(tSlicePlane);

      floorSpecs.forEach((fl) => {
        const isHero = fl.n === HERO_N;
        const dimOther = isHero ? 1.0 : mix(1.0, 0.28, uSlice);
        const rev = ease(fl.tReveal);
        if (isHero) {
          if (heroTrackBase > 0.01) {
            drawCurve3D(g, cam, [[0, fl.n, 0.01], [5.1, fl.n, 0.01]], fl.col, {
              st: 1.8,
              a: a3 * rev * heroTrackBase * 0.65,
              dashed: false,
            });
          }
          if (heroTrackGold > 0.01) {
            drawCurve3D(g, cam, [[0, fl.n, 0.01], [5.1, fl.n, 0.01]], P.gold, {
              st: 3.0,
              a: a3 * rev * heroTrackGold * 0.85,
              dashed: false,
              glow: 8,
            });
          }
        } else {
          drawCurve3D(g, cam, [[0, fl.n, 0.01], [5.1, fl.n, 0.01]], fl.col, {
            st: 1.4,
            a: a3 * rev * dimOther * 0.65,
            dashed: true,
          });
        }
        // Floor label along left Y-axis edge (clean phaseSwap on hero floor 3 -> N = n!)
        const pLbl = cam.project([-0.34, fl.n, 0]);
        if (pLbl.visible) {
          if (isHero) {
            if (heroLblNumOut > 0.01) {
              g.tex(`3`, pLbl.x, pLbl.y, 20, 'formula', {color: P.gold, a: a3 * rev * heroLblNumOut});
            }
            if (heroLblLockIn > 0.01) {
              g.tex(`\\textcolor{${P.gold}}{N = n}`, pLbl.x - 18, pLbl.y, 23, 'formula', {
                a: a3 * rev * heroLblLockIn,
                glow: 10,
              });
            }
          } else {
            g.tex(`${fl.n}`, pLbl.x, pLbl.y, 20, 'formula', {
              color: P.gloss,
              a: a3 * rev * mix(0.9, 0.45, uSlice),
            });
          }
        }
      });

      // N = 0 point-mass spike at (x = 0, y = 0)
      {
        const dim0 = mix(1.0, 0.26, uSlice);
        const rev0 = ease(floorSpecs[0].tReveal);
        const z0H = 1.05 * rev0;
        const p0Bot = cam.project([0.04, 0, 0]);
        const p0Top = cam.project([0.04, 0, z0H]);
        if (p0Bot.visible && p0Top.visible) {
          g.line([p0Bot.x, p0Bot.y, p0Top.x, p0Top.y], P.gold, 4.4, a3 * rev0 * dim0, false, true, false, 10 * dim0);
          drawGlowDot(g, p0Top.x, p0Top.y, 6.5, P.gold, {a: a3 * rev0 * dim0, glow: 12 * dim0});
        }
      }

      // Unified painter-sorted 3D density ribbons for floors N = 1, 2, 3, 4 (exact Gamma(n*10, 10) -> mean = n, var = n/10!)
      const surfaces: Surface3DSpec[] = [];
      const ALPHA_UNIT = 10;
      const RATE_UNIT = 10;
      const bandHalfY = 0.24;

      for (let idx = 1; idx < floorSpecs.length; idx++) {
        const fl = floorSpecs[idx];
        const isHero = fl.n === HERO_N;
        const rev = ease(fl.tReveal);
        const dimOther = isHero ? 1.0 : mix(1.0, 0.24, uSlice);
        const pWeight = 0.55 + 2.4 * STORE_PMF_N[fl.n]; // visual legibility preserving exact peak ordering!
        const xMin = Math.max(0.08, fl.n - 1.55);
        const xMax = Math.min(5.12, fl.n + 1.55);

        surfaces.push({
          fn: (u, v): Vec3 => {
            const dy = (v - fl.n) / bandHalfY;
            const envY = Math.exp(-1.8 * dy * dy);
            const pdf = gammaPdf(u, fl.n * ALPHA_UNIT, RATE_UNIT);
            const z = Math.min(1.58, pdf * pWeight * 1.05 * envY * rev);
            return [u, v, z];
          },
          uRange: [xMin, xMax],
          vRange: [fl.n - bandHalfY, fl.n + bandHalfY],
          opts: {
            nu: 16,
            nv: 6,
            color: fl.col,
            color2: fl.col2,
            wireColor: fl.wire,
            wireSt: 0.65,
            a: a3 * rev * dimOther * (isHero ? mix(0.62, 0.80, uSlice) : 0.56),
            shadeStrength: 0.44,
            yMaxScreen: 855,
          },
        });
      }
      drawSurfaces3D(g, cam, surfaces);

      // Crisp 3D centerline ridge curves on each floor N = 1..4
      for (let idx = 1; idx < floorSpecs.length; idx++) {
        const fl = floorSpecs[idx];
        const isHero = fl.n === HERO_N;
        const rev = ease(fl.tReveal);
        const dimOther = isHero ? 1.0 : mix(1.0, 0.24, uSlice);
        const pWeight = 0.55 + 2.4 * STORE_PMF_N[fl.n];
        const xMin = Math.max(0.08, fl.n - 1.55);
        const xMax = Math.min(5.12, fl.n + 1.55);
        const pts3: Vec3[] = [];
        for (let k = 0; k <= 34; k++) {
          const xk = mix(xMin, xMax, k / 34);
          const zk = Math.min(1.58, gammaPdf(xk, fl.n * ALPHA_UNIT, RATE_UNIT) * pWeight * 1.05 * rev);
          pts3.push([xk, fl.n, zk]);
        }
        drawCurve3D(g, cam, pts3, fl.col, {
          st: isHero ? mix(2.8, 3.8, uSlice) : 2.2,
          a: a3 * rev * dimOther * 0.95,
          glow: isHero ? 12 : 6 * dimOther,
          main: isHero,
        });
      }

      // ---- GOLDEN SLICING PLANE LOCKING ONTO FLOOR N = n (SEG 08!) ----
      if (uSlice > 0.008) {
        // Plane glides cleanly from N = 1.2 -> N = 3 (HERO_N) and locks solid!
        const yPlane = mix(1.2, HERO_N, uSlice);
        const plane3: readonly Vec3[] = [
          [0.05, yPlane, 0],
          [5.15, yPlane, 0],
          [5.15, yPlane, 1.66],
          [0.05, yPlane, 1.66],
        ];
        const plane2 = plane3
          .map((v) => cam.project(v))
          .filter((p) => p.visible)
          .map((p): Point => [p.x, p.y]);
        if (plane2.length === 4) {
          g.poly(plane2, {fill: P.gold, fillAlpha: 0.14 * uSlice, line: P.gold, st: 2.2, a: a3 * uSlice, glow: 8, main: true});
        }

        // Luminous gold-and-cyan highlight on frozen floor curve once locked!
        if (tFreezeSolid > 0.005) {
          const aFr = ease(tFreezeSolid);
          const pFul = cam.project([HERO_N, HERO_N, 0]);
          if (pFul.visible) {
            drawFulcrum(g, pFul.x, pFul.y + 2, {w: 28, h: 22, color: P.green, a: a3 * aFr, glow: 12});
          }
          const pTopLock = cam.project([HERO_N + 0.55, HERO_N, 1.56]);
          if (pTopLock.visible) {
            drawLockGlyph(g, pTopLock.x + 14, pTopLock.y - 16, 15, P.gold, {a: a3 * aFr, glow: 10});
          }
        }
      }

      // ---- RIGHT MATHEMATICAL LEDGER (rx = 1530, x = 1225..1855, ZERO overlaps!) ----
      const rx = 1530;
      g.line([1200, 126, 1200, 836], P.axis, 1.3, a3 * 0.45, false, false, true);

      safeText(g, 'Layered Random-Sum Space', rx, 146, 24, 'anchor', {
        color: P.cyan,
        a: a3,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{Y} = \\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i} \\quad (N = 0, 1, 2, \\dots)`,
        rx,
        214,
        28,
        'formula',
        {color: P.white, a: a3, glow: 8},
      );

      // Golden slice lock readout (SEG 08)
      if (tSlicePlane > 0.005) {
        const aSl = ease(tSlicePlane);
        g.line([1255, 272, 1805, 272], P.axis, 1.2, aSl * 0.45, false, false, true);
        safeText(g, 'Golden Slice Locks Floor', rx, 314, 24, 'anchor', {
          color: P.gold,
          a: aSl,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.gold}}{N = n} \\;\\Longrightarrow\\; Y = \\textcolor{${P.cyan}}{X_1 + \\dots + X_n}`,
          rx,
          380,
          28,
          'formula',
          {color: P.white, a: clamp(tSlicePlane * 1.4), write: tSlicePlane, glow: 10},
        );
      }

      if (tFreezeSolid > 0.005) {
        safeText(g, 'Number of Summands Frozen Solid', rx, 434, 21, 'gloss', {
          color: P.gold,
          a: ease(tFreezeSolid) * 0.94,
          weight: 700,
        });
      }

      // Divide-and-Conquer Strategy (SEG 09)
      if (tDivide > 0.005) {
        const aDv = ease(tDivide);
        g.line([1255, 480, 1805, 480], P.axis, 1.2, aDv * 0.45, false, false, true);
        safeText(g, 'Divide & Conquer Strategy', rx, 520, 24, 'anchor', {
          color: P.green,
          a: aDv,
          weight: 700,
        });
        g.tex(
          `\\text{1. Fixed } n:\\quad \\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N = n]}`,
          rx,
          584,
          28,
          'formula',
          {color: P.white, a: clamp(tDivide * 1.4), write: tDivide, glow: 8},
        );
      }

      if (tApplyLie > 0.005) {
        g.tex(
          `\\text{2. Apply LIE:}\\quad \\mathbb{E}[Y] = \\mathbb{E}\\bigl[\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]}\\bigr]`,
          rx,
          662,
          28,
          'formula',
          {color: P.white, a: clamp(tApplyLie * 1.4), write: tApplyLie, glow: 10},
        );
      }

      // SEG 10 Finale Anchor (y = 758..812 << 885)
      if (tFamiliar > 0.005) {
        const aFm = ease(tFamiliar);
        g.line([1255, 728, 1805, 728], P.gold, 1.8, aFm * 0.65, false, false, false, 6);
        safeText(g, 'Conditioning Restores Fixed Sums', rx, 784, 25, 'anchor', {
          color: P.gold,
          a: aFm,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s36: Freezing N = n and Dropping Independent Conditioning
  // frames=4153, speechFrames=4114, holdFrames=0, maxAnimFinish<=4099
  // =========================================================================
  s36_freezing_n_and_dropping_cond: (g, b) => {
    const intro = b.intro(0.5);
    const tFloor = onAt(b, 94, 72); // SEG 01: "frozen floor where you visited exactly n bookstores[94..359]"
    const tTen = onAt(b, 326, 60); // "say ten[326..359]"
    const tGoalCond = onAt(b, 517, 78); // SEG 02: "E of Y given N equals little n[517..749]"
    const tTwoMoves = onAt(b, 820, 60); // SEG 03: "two surgical algebraic moves[820..1009]"
    const tMove1 = onAt(b, 1055, 66); // SEG 04: "Move one: knowing N = n[1055..1240]"
    const tReplaceN = onAt(b, 1252, 72); // "replace capital N by fixed little n[1252..1450]"
    const tExpandN = onAt(b, 1526, 78); // SEG 05: "E[X_1 + ... + X_n | N = n][1526..1931]"
    const tMove2 = onAt(b, 1994, 66); // SEG 06: "Move two unleashes third independence pillar[1994..2153]"
    const tIndepBadge = onAt(b, 2207, 72); // SEG 07: "N completely independent of X_1 .. X_n[2207..2444]"
    const tDropCond = onAt(b, 2708, 78); // SEG 08: "drop the conditioning bar cleanly[2708..2821]"
    const tLinSum = onAt(b, 2900, 72); // SEG 09: "ordinary fixed sum linearity across n stores[2900..3150]"
    const tYieldNEx = onAt(b, 3155, 72); // "yields little n times E of X[3155..3308]"
    const tTenCheck = onAt(b, 3383, 72); // SEG 10: "visiting ten stores expects ten times average[3383..3650]"
    const tEssSwap = onAt(b, 3720, 72); // SEG 11: "Yet notice how essential independence was[3707..4106]"
    const tFailWarn = onAt(b, 3865, 78); // "without N independent of X_i ... would fail[3865..4091]" (finishes 3943 <= 4099!)

    const [capNOut, lowNIn] = phaseSwap(tReplaceN);
    const [withCondOut, droppedIn] = phaseSwap(tDropCond);
    const [sumLinOut, finalNExIn] = phaseSwap(tYieldNEx);
    const [check10Out, warnEssIn] = phaseSwap(tEssSwap);

    // ---- Top Header ----
    safeText(g, 'Freezing the Floor  ·  Two Surgical Moves', 960, 54, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP FROZEN FLOOR STAGE (y = 128..272): Ten Locked Bookstore Nodes ----
    if (tFloor > 0.005) {
      const aFl = ease(tFloor);
      const xStart = 280;
      const xEnd = 1640;
      const floorY = 244;

      // Solid golden frozen floor beam
      g.line([xStart - 60, floorY, xEnd + 50, floorY], P.gold, 3.0, aFl * 0.9, false, true, false, 10);
      drawLockGlyph(g, 178, floorY - 26, 18, P.gold, {a: aFl, glow: 10});

      // Exactly 10 bookstore nodes along the frozen floor!
      const nStores = 10;
      for (let i = 0; i < nStores; i++) {
        const u = i / (nStores - 1);
        const sx = mix(xStart, xEnd, u);
        const pNode = ease(clamp(tFloor * 1.5 - u * 0.45));
        if (pNode <= 0.01) continue;
        drawOpenBook(g, sx, floorY - 32, 20, P.cyan, {a: pNode * 0.94, glow: 8, fillAlpha: 0.24});
        drawGlowDot(g, sx, floorY, 4.5, P.gold, {a: pNode, glow: 6});

        // Subtle identical mini bell shimmer over each store during SEG 09 ("identically distributed")
        if (tLinSum > 0.005) {
          const aBell = ease(tLinSum) * 0.72;
          const pts: Point[] = [];
          for (let k = 0; k <= 14; k++) {
            const bx = mix(sx - 26, sx + 26, k / 14);
            const z = (k / 14 - 0.5) / 0.22;
            const by = floorY - 56 - 20 * Math.exp(-0.5 * z * z);
            pts.push([bx, by]);
          }
          g.path(pts, P.lightCyan, 1.8, aBell, false, false, 4);
        }
      }

      // Upper golden brace: n stores (phaseSwaps cleanly to n = 10 stores at SEG 01 "say ten"!)
      drawBrace(g, xStart - 22, xEnd + 22, 146, {dir: 'up', depth: 14, color: P.gold, st: 2.0, a: aFl * 0.85, glow: 6});
      const [nGenOut, nTenIn] = phaseSwap(tTen);
      if (nGenOut > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{n}\\;\\text{Bookstores}`, 960, 114, 24, 'formula', {
          color: P.gold,
          a: aFl * nGenOut,
          glow: 8,
        });
      }
      if (nTenIn > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{N = n}\\;\\;(\\text{e.g., } n = 10\\text{ stores})`, 960, 114, 24, 'formula', {
          color: P.gold,
          a: nTenIn,
          glow: 8,
        });
      }
    }

    // ---- CENTER SURGICAL ALGEBRAIC STAGE (y = 310..680) ----
    if (tTwoMoves > 0.005) {
      g.line([180, 290, 1740, 290], P.axis, 1.2, ease(tTwoMoves) * 0.45);
    }

    // ROW 1 (y = 374): Move 1 — Replace uppercase N by fixed lowercase n atop the sum
    if (tMove1 > 0.005) {
      const aM1 = ease(tMove1);
      safeText(g, 'Move 1', 210, 356, 25, 'anchor', {color: P.gold, a: aM1, weight: 700});
      safeText(g, 'Freeze Upper Limit', 210, 392, 20, 'gloss', {color: P.gloss, a: aM1 * 0.9});
    }

    if (tGoalCond > 0.005 && capNOut > 0.005) {
      g.tex(
        `\\mathbb{E}\\bigl[\\textcolor{${P.gold}}{Y} \\mid \\textcolor{${P.gold}}{N = n}\\bigr] \\;=\\; \\mathbb{E}\\!\\left[\\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i} \\;\\mid\\; \\textcolor{${P.gold}}{N = n}\\right]`,
        960,
        374,
        38,
        'formula',
        {color: P.white, a: clamp(tGoalCond * 1.4) * capNOut, write: tGoalCond, glow: 10},
      );
    }
    if (lowNIn > 0.005) {
      g.tex(
        `\\mathbb{E}\\bigl[\\textcolor{${P.gold}}{Y} \\mid \\textcolor{${P.gold}}{N = n}\\bigr] \\;=\\; \\mathbb{E}\\!\\left[\\sum_{i=1}^{\\textcolor{${P.gold}}{n}} \\textcolor{${P.cyan}}{X_i} \\;\\mid\\; \\textcolor{${P.gold}}{N = n}\\right]`,
        960,
        374,
        38,
        'formula',
        {color: P.white, a: lowNIn, glow: 10},
      );
      // Right callout confirming N -> n replacement
      g.tex(`\\textcolor{${P.gold}}{N \\longrightarrow n}`, 1675, 374, 28, 'formula', {
        a: lowNIn * 0.95,
        glow: 10,
      });
    }

    // ROW 2 (y = 506): Move 2 — Expanded fixed-n sum -> Drop Conditioning via Pillar 3!
    if (tMove2 > 0.005) {
      const aM2 = ease(tMove2);
      safeText(g, 'Move 2', 210, 488, 25, 'anchor', {color: P.green, a: aM2, weight: 700});
      safeText(g, 'Drop Conditioning', 210, 524, 20, 'gloss', {color: P.gloss, a: aM2 * 0.9});
    }

    if (tExpandN > 0.005 && withCondOut > 0.005) {
      const [gCol, cCol] = crossfade(tDropCond);
      if (gCol > 0.01) {
        g.tex(
          `=\\; \\mathbb{E}\\bigl[\\textcolor{${P.cyan}}{X_1 + \\dots + X_n} \\mid \\textcolor{${P.gold}}{N = n}\\bigr]`,
          960,
          506,
          40,
          'formula',
          {color: P.white, a: clamp(tExpandN * 1.4) * withCondOut * gCol, write: tExpandN, glow: 10},
        );
      }
      if (cCol > 0.01) {
        g.tex(
          `=\\; \\mathbb{E}\\bigl[\\textcolor{${P.cyan}}{X_1 + \\dots + X_n} \\mid \\textcolor{${P.coral}}{N = n}\\bigr]`,
          960,
          506,
          40,
          'formula',
          {color: P.white, a: withCondOut * cCol, glow: 10},
        );
      }
    }
    if (droppedIn > 0.005) {
      g.tex(
        `=\\; \\mathbb{E}\\!\\left[\\textcolor{${P.cyan}}{X_1 + \\dots + X_n}\\right]`,
        960,
        506,
        42,
        'formula',
        {color: P.white, a: droppedIn, glow: 10},
      );
      drawCheckMark(g, 1298, 506, 16, P.green, {a: droppedIn, glow: 10});
    }

    // Right Pillar-3 Independence Badge (x = 1665, y = 506)
    if (tIndepBadge > 0.005) {
      const aIb = ease(tIndepBadge);
      g.tex(`\\textcolor{${P.gold}}{N} \\perp \\textcolor{${P.cyan}}{X_1, \\dots, X_n}`, 1665, 492, 26, 'formula', {
        color: P.green,
        a: clamp(tIndepBadge * 1.4),
        write: tIndepBadge,
        glow: 10,
      });
      safeText(g, 'Pillar 3  ·  Zero News', 1665, 536, 20, 'gloss', {color: P.green, a: aIb * 0.92, weight: 700});
    }

    // ROW 3 (y = 636): Ordinary Fixed-Sum Linearity -> n * E[X]
    if (tLinSum > 0.005 && sumLinOut > 0.005) {
      g.tex(
        `=\\; \\mathbb{E}[\\textcolor{${P.cyan}}{X_1}] + \\mathbb{E}[\\textcolor{${P.cyan}}{X_2}] + \\dots + \\mathbb{E}[\\textcolor{${P.cyan}}{X_n}]`,
        960,
        636,
        38,
        'formula',
        {color: P.white, a: clamp(tLinSum * 1.4) * sumLinOut, write: tLinSum, glow: 10},
      );
    }
    if (finalNExIn > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N = n]} \\;=\\; \\textcolor{${P.gold}}{n}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        636,
        46,
        'formula',
        {color: P.white, a: finalNExIn, glow: 14},
      );
      safeText(g, 'Fixed-Sum Linearity', 210, 636, 22, 'anchor', {color: P.cyan, a: finalNExIn, weight: 700});
      drawCheckMark(g, 1345, 636, 18, P.green, {a: finalNExIn, glow: 12});
    }

    // ---- LOWER BAND (y = 720..845 << 885): Common-Sense n=10 Check -> Essential Independence Warning ----
    if (tTenCheck > 0.005) {
      g.line([210, 718, 1710, 718], P.axis, 1.3, ease(tTenCheck) * 0.5);

      if (check10Out > 0.005) {
        g.tex(
          `\\text{Common Sense Check:}\\quad \\mathbb{E}[Y \\mid \\textcolor{${P.gold}}{N = 10}] \\;=\\; \\textcolor{${P.gold}}{10}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
          960,
          788,
          32,
          'formula',
          {color: P.white, a: clamp(tTenCheck * 1.4) * check10Out, write: tTenCheck, glow: 10},
        );
      }

      if (warnEssIn > 0.005) {
        safeText(g, 'Why Independence Was Essential', 960, 750, 23, 'anchor', {
          color: P.coral,
          a: warnEssIn,
          weight: 700,
        });
        if (tFailWarn > 0.005) {
          g.tex(
            `\\text{Without } \\textcolor{${P.gold}}{N} \\perp \\textcolor{${P.cyan}}{X_i}: \\quad \\mathbb{E}[X_1 + \\dots + X_n \\mid N = n] \\;\\textcolor{${P.coral}}{\\neq}\\; \\mathbb{E}[X_1 + \\dots + X_n]`,
            960,
            808,
            28,
            'formula',
            {color: P.white, a: clamp(tFailWarn * 1.4) * warnEssIn, write: tFailWarn, glow: 8},
          );
        }
      }
    }
  },

  // =========================================================================
  // s37: Promoting E[Y | N = n] = n E[X] Into a Random Variable Equality
  // frames=3388, speechFrames=3349, holdFrames=0, maxAnimFinish<=3334
  // =========================================================================
  s37_cond_mean_promoted_to_rv: (g, b) => {
    const intro = b.intro(0.5);
    const tNumEq = onAt(b, 271, 78); // SEG 02: "E[Y | N = n] = n E[X][271..624]"
    const tConcrete10 = onAt(b, 691, 72); // SEG 03: "fixed integer like ten, both sides concrete numbers[691..854]"
    const tElevate = onAt(b, 974, 72); // SEG 04: "signature elevation into random variables[974..1171]"
    const tLeftRv = onAt(b, 1372, 66); // SEG 05: "E[Y | N] on the left[1372..1483]"
    const tRightRv = onAt(b, 1525, 66); // SEG 06: "N times constant E[X] on the right[1525..1693]"
    const tLadder = onAt(b, 1746, 84); // SEG 07: "realization by realization across every integer n[1746..1974]"
    const tRowLeftN = onAt(b, 2063, 78); // SEG 08: "Whenever N = n, E[Y | N] takes E[Y | N = n][2063..2412]"
    const tRowRightN = onAt(b, 2468, 78); // SEG 09: "N * E[X] takes exact matching value n * E[X][2468..2782]"
    const tMatchAll = onAt(b, 2845, 72); // SEG 10: "match in every outcome of N[2845..2960]"
    const tRvIdentity = onAt(b, 3154, 78); // "E[Y | N] = N * E[X][3154..3334]" (finishes 3232 <= 3334!)
    const tRvBadge = onAt(b, 3228, 66); // "identical as random variables" (finishes 3294 <= 3334!)

    const concreteFade = offAt(b, 1170, 54);

    // ---- Top Header ----
    safeText(g, 'From Numbers to Random Variables', 960, 54, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP STAGE: Starting Number-to-Number Equality (dims softly once RV ladder takes over) ----
    if (tNumEq > 0.005) {
      const topDim = mix(1.0, 0.56, ease(tLeftRv));
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N = n]} \\;=\\; \\textcolor{${P.gold}}{n}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        142,
        42,
        'formula',
        {color: P.white, a: clamp(tNumEq * 1.4) * topDim, write: tNumEq, glow: 10},
      );

      // SEG 03: Concrete number callouts (fade cleanly before RV elevation!)
      if (tConcrete10 > 0.005 && concreteFade > 0.005) {
        const aC = ease(tConcrete10) * concreteFade;
        safeText(g, 'Concrete Number', 510, 142, 23, 'anchor', {color: P.gloss, a: aC, weight: 700});
        safeText(g, 'Concrete Number', 1410, 142, 23, 'anchor', {color: P.gloss, a: aC, weight: 700});
        drawCalloutArc(g, [618, 142], [708, 142], {bend: 0, color: P.gloss, st: 1.8, a: aC * 0.85, t: tConcrete10});
        drawCalloutArc(g, [1302, 142], [1192, 142], {bend: 0, color: P.gloss, st: 1.8, a: aC * 0.85, t: tConcrete10});
        g.tex(
          `n = 10:\\quad \\mathbb{E}[Y \\mid N = 10] = 10\\,\\mathbb{E}[X]\\quad (\\text{number} = \\text{number})`,
          960,
          212,
          26,
          'formula',
          {color: P.gold, a: aC, glow: 6},
        );
      }
    }

    // ---- MAIN STAGE: Point-by-Point Mirror Ladder of Two Random Variables (y = 248..696) ----
    if (tElevate > 0.005) {
      g.line([180, 236, 1740, 236], P.axis, 1.3, ease(tElevate) * 0.5);
    }

    // Column Headers: Left E[Y | N] vs Right N * E[X]
    if (tLeftRv > 0.005) {
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]}`, 520, 286, 40, 'formula', {
        a: clamp(tLeftRv * 1.4),
        write: tLeftRv,
        glow: 12,
      });
      safeText(g, 'Random Variable', 520, 336, 21, 'gloss', {color: P.green, a: ease(tLeftRv) * 0.92, weight: 700});
    }
    if (tRightRv > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, 1400, 286, 40, 'formula', {
        a: clamp(tRightRv * 1.4),
        write: tRightRv,
        glow: 12,
      });
      safeText(g, 'Random Variable', 1400, 336, 21, 'gloss', {color: P.gold, a: ease(tRightRv) * 0.92, weight: 700});
    }

    // Center Discrete Realization Spine (x = 960) + Exact 1:1 Proportional Left/Right Wings!
    if (tLadder > 0.005) {
      const aL = ease(tLadder);

      const rows: readonly {
        y: number;
        nLabel: string;
        units: number;
        leftTex: string;
        rightTex: string;
        isGen?: boolean;
      }[] = [
        {y: 398, nLabel: 'N = 0', units: 0.0, leftTex: '\\mathbb{E}[Y \\mid N = 0]', rightTex: '0 \\cdot \\mathbb{E}[X]'},
        {y: 460, nLabel: 'N = 1', units: 1.0, leftTex: '\\mathbb{E}[Y \\mid N = 1]', rightTex: '1 \\cdot \\mathbb{E}[X]'},
        {y: 522, nLabel: 'N = 2', units: 2.0, leftTex: '\\mathbb{E}[Y \\mid N = 2]', rightTex: '2 \\cdot \\mathbb{E}[X]'},
        {y: 584, nLabel: 'N = 3', units: 3.0, leftTex: '\\mathbb{E}[Y \\mid N = 3]', rightTex: '3 \\cdot \\mathbb{E}[X]'},
        {y: 658, nLabel: 'N = n', units: 3.6, leftTex: '\\mathbb{E}[Y \\mid N = n]', rightTex: 'n \\cdot \\mathbb{E}[X]', isGen: true},
      ];

      // Subtle vertical connector ticks ONLY in clean gaps between dot and next label (never crossing '='!)
      for (let i = 0; i < rows.length - 1; i++) {
        const yTop = rows[i].y + 10;
        const yBot = rows[i + 1].y - 36;
        if (yBot - yTop > 6) {
          g.line([960, yTop, 960, yBot], P.gold, 1.6, aL * 0.45, false, false, true);
        }
      }

      const unitPx = 86; // exact 1:1 linear bar scaling!
      const barHalfH = 12;

      rows.forEach((r, idx) => {
        const rowProg = r.isGen
          ? ease(tRowLeftN)
          : ease(clamp(tLadder * 1.55 - idx * 0.14));
        if (rowProg <= 0.01) return;

        // Center spine outcome badge (pure floating g.tex on clean black gap)
        drawGlowDot(g, 960, r.y, r.isGen ? 6.5 : 5.0, P.gold, {a: rowProg, glow: r.isGen ? 12 : 6});
        g.tex(`\\textcolor{${P.gold}}{${r.nLabel}}`, 960, r.y - 22, r.isGen ? 22 : 20, 'formula', {
          a: rowProg,
          glow: r.isGen ? 8 : 0,
        });

        // Left emerald wing bar (exact proportional length = units * 86 px)
        const leftLen = r.units * unitPx * rowProg;
        if (leftLen > 2) {
          drawQuadBand(g, 892 - leftLen, r.y - barHalfH, 892, r.y + barHalfH, {
            fill: P.green,
            fill2: P.cyan,
            fillAlpha: r.isGen ? 0.36 : 0.24,
            line: P.green,
            st: r.isGen ? 2.4 : 1.8,
            a: rowProg,
            glow: r.isGen ? 10 : 4,
            main: true,
          });
        } else {
          drawGlowDot(g, 892, r.y, 4.5, P.green, {a: rowProg, glow: 6});
        }
        g.tex(`\\textcolor{${P.green}}{${r.leftTex}}`, 380, r.y, r.isGen ? 26 : 22, 'formula', {
          a: rowProg,
          glow: r.isGen ? 8 : 0,
        });

        // Right gold-cyan wing bar (EXACT SAME proportional length = units * 86 px!)
        const rightProg = r.isGen ? ease(tRowRightN) : rowProg;
        if (rightProg > 0.01) {
          const rightLen = r.units * unitPx * rightProg;
          if (rightLen > 2) {
            drawQuadBand(g, 1028, r.y - barHalfH, 1028 + rightLen, r.y + barHalfH, {
              fill: P.gold,
              fill2: P.cyan,
              fillAlpha: r.isGen ? 0.36 : 0.24,
              line: P.gold,
              st: r.isGen ? 2.4 : 1.8,
              a: rightProg,
              glow: r.isGen ? 10 : 4,
              main: true,
            });
          } else {
            drawGlowDot(g, 1028, r.y, 4.5, P.gold, {a: rightProg, glow: 6});
          }
          g.tex(`\\textcolor{${P.gold}}{${r.rightTex}}`, 1540, r.y, r.isGen ? 26 : 22, 'formula', {
            a: rightProg,
            glow: r.isGen ? 8 : 0,
          });
        }

        // Exact matching equals pulse & checkmarks at SEG 10 ("match in every outcome of N")
        if (tMatchAll > 0.005) {
          const mProg = ease(clamp(tMatchAll * 1.4 - idx * 0.08));
          if (mProg > 0.01) {
            drawCheckMark(g, 1735, r.y, 13, P.green, {st: 2.5, a: mProg, glow: 8});
          }
        }
      });
    }

    // ---- GRAND RANDOM-VARIABLE EQUALITY LOCK (y = 716..845 << 885) ----
    if (tRvIdentity > 0.005) {
      g.line([210, 712, 1710, 712], P.gold, 2.0, ease(tRvIdentity) * 0.72, false, false, false, 8);
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]} \\;=\\; \\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        784,
        48,
        'formula',
        {color: P.white, a: clamp(tRvIdentity * 1.4), write: tRvIdentity, glow: 14},
      );
    }
    if (tRvBadge > 0.005) {
      const aB = ease(tRvBadge);
      drawCheckMark(g, 1296, 784, 18, P.green, {a: aB, glow: 12});
      safeText(g, 'Identical Random Variables', 1510, 784, 24, 'anchor', {
        color: P.gold,
        a: aB,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s38: Applying LIE — Pulling the Deterministic Constant E[X] Outside
  // frames=3804, speechFrames=3765, holdFrames=0, maxAnimFinish<=3750
  // =========================================================================
  s38_lie_pulls_constant_out: (g, b) => {
    const intro = b.intro(0.5);
    const tCarried = onAt(b, 176, 66); // SEG 01: "our new random variable equality[176..278]"
    const tLieEq = onAt(b, 444, 76); // SEG 02: "E[Y] = E[E[Y | N]][444..720]"
    const tSubArc = onAt(b, 812, 72); // SEG 03: "Substitute E[Y | N] = N E[X] inside[812..1129]"
    const tSubSwap = onAt(b, 1037, 72); // "straight inside the outer brackets[1037..1129]"
    const tTypeHdr = onAt(b, 1519, 66); // SEG 05: "vital type check[1519..1658]"
    const tTwoFact = onAt(b, 1823, 66); // SEG 06: "two factors: N and E[X][1823..2033]"
    const tFocusN = onAt(b, 2100, 76); // SEG 07: "N is a random variable glowing gold[2100..2371]"
    const tFluctN = onAt(b, 2240, 140); // sample weekend oscillation settling cleanly by f=2380!
    const tAskEx = onAt(b, 2437, 54); // SEG 08: "What about E of X[2437..2483]"
    const tConstEx = onAt(b, 2561, 78); // SEG 09: "NOT random at all, deterministic constant[2561..2909]"
    const tPullArc = onAt(b, 2983, 84); // SEG 10: "Pulling that constant straight outside[2983..3130]"
    const tFinalEq = onAt(b, 3132, 78); // "yields E[N] * E[X][3132..3292]"
    const tHeavyLift = onAt(b, 3404, 78); // SEG 11: "careful distinction ... heavy lifting[3404..3733]" (finishes 3482 <= 3750!)

    const [lieInnerOut, subInnerIn] = phaseSwap(tSubSwap);

    // ---- Top Header ----
    safeText(g, 'Applying LIE  ·  Random Variable vs. Constant', 960, 54, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP CARRIED IDENTITY & MAIN SUBSTITUTION STAGE (y = 118..296) ----
    if (tCarried > 0.005) {
      const dimC = mix(1.0, 0.52, ease(tSubSwap));
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]} \\;=\\; \\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        122,
        30,
        'formula',
        {color: P.white, a: clamp(tCarried * 1.4) * dimC, write: tCarried, glow: 8},
      );
    }

    // Substitution arc from top identity down into main outer expectation brackets (fades cleanly after swap)
    const subArcA = ease(tSubArc) * offAt(b, 1460, 48);
    if (subArcA > 0.01) {
      drawCalloutArc(g, [1045, 148], [1045, 212], {
        bend: -0.22,
        color: P.gold,
        st: 2.6,
        a: subArcA * 0.9,
        t: tSubArc,
        glow: 10,
      });
    }

    // Main equation at (960, 248): E[Y] = E[E[Y | N]] -> phaseSwap -> E[Y] = E[N * E[X]]
    if (tLieEq > 0.005 && lieInnerOut > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}\\!\\Bigl[\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]}\\Bigr]`,
        960,
        248,
        46,
        'formula',
        {color: P.white, a: clamp(tLieEq * 1.4) * lieInnerOut, write: tLieEq, glow: 10},
      );
      safeText(g, 'By LIE', 662, 248, 22, 'anchor', {color: P.gold, a: ease(tLieEq) * lieInnerOut, weight: 700});
    }

    if (subInnerIn > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}\\!\\Bigl[\\,\\textcolor{${P.gold}}{N} \\cdot \\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\,\\Bigr]`,
        960,
        248,
        48,
        'formula',
        {color: P.white, a: subInnerIn, glow: 12},
      );

      // SEG 10: Radiant golden constant slide-out arc lifting E[X] cleanly outside the outer brackets!
      if (tPullArc > 0.005) {
        const aP = ease(tPullArc);
        drawCalloutArc(g, [1110, 210], [1268, 210], {
          bend: -0.42,
          color: P.cyan,
          st: 3.2,
          a: aP,
          t: tPullArc,
          glow: 12,
        });
        safeText(g, 'Pull Constant Out', 1396, 206, 22, 'anchor', {color: P.cyan, a: aP, weight: 700});
      }
    }

    // ---- CENTERPIECE TYPE-CHECK THEATER (y = 330..692, ZERO boxes!) ----
    if (tTypeHdr > 0.005) {
      const aTh = ease(tTypeHdr);
      g.line([180, 326, 1740, 326], P.axis, 1.3, aTh * 0.48);
      safeText(g, 'Vital Type Check Inside the Outer Brackets', 960, 360, 25, 'anchor', {
        color: P.gloss,
        a: aTh,
        weight: 700,
      });
    }

    // Diverging factor pointers from N and E[X] inside brackets down to twin sanctuaries (clearing brackets cleanly!)
    if (tTwoFact > 0.005) {
      const aTf = ease(tTwoFact);
      drawCalloutArc(g, [998, 282], [562, 404], {
        bend: 0.14,
        color: P.gold,
        st: 2.2,
        a: aTf * 0.85,
        t: tTwoFact,
        glow: 8,
      });
      drawCalloutArc(g, [1106, 284], [1358, 404], {
        bend: -0.20,
        color: P.cyan,
        st: 2.2,
        a: aTf * 0.85,
        t: tTwoFact,
        glow: 8,
      });
    }

    // LEFT SANCTUARY (cx = 520): Capital N — Random Variable (Fluctuating Gold PMF!)
    if (tTwoFact > 0.005) {
      const aL = ease(tTwoFact);
      const boostN = mix(0.65, 1.0, ease(tFocusN));
      const cx = 520;
      const cy = 516;
      drawRing(g, cx, cy, 118, P.gold, {st: mix(1.8, 2.8, ease(tFocusN)), a: aL * boostN * 0.55, glow: 10, segs: 56});

      const axN = createAxes2D({
        x0: cx - 84,
        x1: cx + 84,
        y0: cy + 50,
        y1: cy - 42,
        xRange: [-0.3, 5.3],
        yRange: [0, 0.34],
      });
      g.line([axN.x0, axN.y0, axN.x1, axN.y0], P.axis, 1.6, aL * 0.78);
      STORE_PMF_N.forEach((p, k) => {
        drawStem(g, axN, k, p, P.gold, {a: aL * boostN * 0.88, st: 3.4, dotR: 4.8, glow: 8});
      });

      // Smooth traveling weekend realization dot gliding across n = 1 -> 4 -> 2 (settles at f=2380!)
      if (tFocusN > 0.005) {
        const uF = ease(tFluctN);
        const curN = 2.5 + 1.5 * Math.sin(uF * Math.PI * 2);
        const sx = axN.px(curN);
        drawRing(g, sx, axN.y0, 11, P.gold, {st: 2.2, a: ease(tFocusN) * 0.92, glow: 12});
        drawGlowDot(g, sx, axN.y0, 4.8, P.white, {a: ease(tFocusN), glow: 10});
      }

      g.tex(`\\textcolor{${P.gold}}{N}`, cx, cy - 72, 34, 'formula', {a: aL * boostN, glow: 12});
      if (tFocusN > 0.005) {
        safeText(g, 'Random Variable', cx, 660, 26, 'anchor', {color: P.gold, a: ease(tFocusN), weight: 700});
        safeText(g, 'Fluctuates Weekend to Weekend', cx, 696, 20, 'gloss', {color: P.gloss, a: ease(tFocusN) * 0.9});
      }
    }

    // RIGHT SANCTUARY (cx = 1400): E[X] — Deterministic Constant (Calm Pinned Cyan Spike!)
    if (tTwoFact > 0.005) {
      const aR = ease(tTwoFact);
      const boostEx = mix(0.65, 1.0, ease(tConstEx));
      const cx = 1400;
      const cy = 516;
      drawRing(g, cx, cy, 118, P.cyan, {st: mix(1.8, 2.8, ease(tConstEx)), a: aR * boostEx * 0.55, glow: 10, segs: 56});

      const axC = createAxes2D({
        x0: cx - 84,
        x1: cx + 84,
        y0: cy + 50,
        y1: cy - 42,
        xRange: [0, 2],
        yRange: [0, 1],
      });
      g.line([axC.x0, axC.y0, axC.x1, axC.y0], P.axis, 1.6, aR * 0.78);
      // Single calm pinned deterministic delta needle right at center!
      const pinX = axC.px(1.0);
      g.line([pinX, axC.y0, pinX, axC.py(0.86)], P.cyan, 4.6, aR * boostEx, false, true, false, 12);
      drawGlowDot(g, pinX, axC.py(0.86), 7.2, P.cyan, {a: aR * boostEx, glow: 14});
      if (tConstEx > 0.005) {
        drawRing(g, pinX, axC.py(0.86), 16, P.green, {st: 2.2, a: ease(tConstEx) * 0.9, glow: 10});
      }

      g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, cx, cy - 72, 32, 'formula', {a: aR * boostEx, glow: 12});

      // Brief "?" prompt at SEG 08 ("What about E of X"), phaseSwapping cleanly to "Deterministic Constant" at SEG 09!
      const [askOut, constIn] = phaseSwap(tConstEx);
      if (tAskEx > 0.005 && askOut > 0.005) {
        safeText(g, 'Random or Constant?', cx, 660, 25, 'anchor', {
          color: P.gloss,
          a: ease(tAskEx) * askOut,
          weight: 700,
        });
      }
      if (constIn > 0.005) {
        safeText(g, 'Deterministic Constant', cx, 660, 26, 'anchor', {color: P.cyan, a: constIn, weight: 700});
        safeText(g, 'One Fixed Average Per Store', cx, 696, 20, 'gloss', {color: P.gloss, a: constIn * 0.9});
      }
    }

    // ---- LOWER FINAL RESULT BAND (y = 736..848 << 885) ----
    if (tFinalEq > 0.005) {
      g.line([180, 732, 1740, 732], P.gold, 1.8, ease(tFinalEq) * 0.68, false, false, false, 6);

      // Left linearity-of-constant reminder
      g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{c}\\,\\textcolor{${P.gold}}{N}] = \\textcolor{${P.cyan}}{c}\\,\\mathbb{E}[\\textcolor{${P.gold}}{N}]`, 365, 798, 28, 'formula', {
        color: P.gloss,
        a: ease(tFinalEq) * 0.9,
      });

      // Hero final result
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}[\\textcolor{${P.gold}}{N}]\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        985,
        798,
        48,
        'formula',
        {color: P.white, a: clamp(tFinalEq * 1.4), write: tFinalEq, glow: 14},
      );

      if (tHeavyLift > 0.005) {
        const aHl = ease(tHeavyLift);
        drawCheckMark(g, 1345, 798, 18, P.green, {a: aHl, glow: 12});
        safeText(g, 'Type Clarity Did the Lifting', 1565, 798, 23, 'anchor', {
          color: P.gold,
          a: aHl,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s39: Expected Total Spend — E[Y] = E[N] E[X] and the $1,000 Check
  // frames=3412, speechFrames=3373, holdFrames=0, maxAnimFinish<=3358
  // =========================================================================
  s39_wald_mean_formula: (g, b) => {
    const intro = b.intro(0.5);
    const tHypSum = onAt(b, 355, 72); // SEG 02: "When Y sums a random number N ... i.i.d. X_i[355..775]"
    const tHypIndep = onAt(b, 520, 72); // "i.i.d. X_i independent of N[520..775]"
    const tHeroLaw = onAt(b, 894, 78); // SEG 03: "E[Y] = E[N] * E[X][894..1117]"
    const tEng1 = onAt(b, 1353, 66); // SEG 05: "Expected total spending[1353..1428]"
    const tEng2 = onAt(b, 1476, 66); // "expected stores visited[1476..1565]"
    const tEng3 = onAt(b, 1595, 66); // "expected spending inside typical store[1595..1730]"
    const tBoardNums = onAt(b, 1800, 66); // SEG 06: "Tsitsiklis's exact numbers from lecture board[1800..1936]"
    const tTenStores = onAt(b, 1982, 72); // SEG 07: "Expect ten bookstores ... E[N] = 10[1982..2152]"
    const tHundred = onAt(b, 2218, 72); // SEG 08: "one hundred dollars per store ... E[X] = 100[2218..2428]"
    const tMult = onAt(b, 2468, 78); // SEG 09: "Multiplying ten by one hundred ... $1,000[2468..2704]"
    const tValidated = onAt(b, 2800, 72); // SEG 10: "Rigorous conditional proof validates[2800..3001]"
    const tShapeInv = onAt(b, 3076, 78); // SEG 11: "zero knowledge of full shape beyond averages[3076..3344]"
    const tShapeMorph = onAt(b, 3160, 150); // smooth distribution morph with FIXED fulcrum! (finishes 3310 <= 3358!)

    // ---- Top Header ----
    safeText(g, 'Section 4.5  ·  Expected Value of a Random Sum', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP HYPOTHESIS LINE & MONUMENTAL HERO LAW (y = 112..252) ----
    if (tHypSum > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{Y} = \\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i}`,
        tHypIndep > 0.01 ? mix(960, 735, ease(tHypIndep)) : 960,
        118,
        28,
        'formula',
        {color: P.white, a: clamp(tHypSum * 1.4), write: tHypSum, glow: 6},
      );
    }
    if (tHypIndep > 0.005) {
      g.tex(
        `\\bigl(\\textcolor{${P.cyan}}{X_i}\\text{ i.i.d.},\\;\\textcolor{${P.gold}}{N} \\perp \\textcolor{${P.cyan}}{X_i}\\bigr)`,
        1110,
        118,
        26,
        'formula',
        {color: P.gloss, a: clamp(tHypIndep * 1.4), write: tHypIndep},
      );
    }

    // Subtle radiant orbital stage opening at intro, framing the Hero Law at f=894!
    drawRing(g, 960, 212, 58, P.gold, {st: 1.4, a: intro * mix(0.32, 0.0, ease(tHeroLaw)), glow: 10});

    if (tHeroLaw > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}[\\textcolor{${P.gold}}{N}]\\,\\mathbb{E}[\\textcolor{${P.cyan}}{X}]`,
        960,
        208,
        56,
        'formula',
        {color: P.white, a: clamp(tHeroLaw * 1.4), write: tHeroLaw, glow: 14},
      );
    }

    // ---- PLAIN-ENGLISH DIVERGING CALLOUTS (y = 266..352) ----
    if (tEng1 > 0.005) {
      const a1 = ease(tEng1);
      drawCalloutArc(g, [798, 256], [405, 318], {bend: 0.12, color: P.gold, st: 2.0, a: a1 * 0.85, t: tEng1, glow: 6});
      safeText(g, 'Expected Total Spending', 390, 344, 23, 'anchor', {color: P.gold, a: a1, weight: 700});
    }
    if (tEng2 > 0.005) {
      const a2 = ease(tEng2);
      g.line([984, 258, 960, 316], P.gold, 2.0, a2 * 0.85, true, false, false, 6);
      safeText(g, 'Expected Stores Visited', 960, 344, 23, 'anchor', {color: P.gold, a: a2, weight: 700});
    }
    if (tEng3 > 0.005) {
      const a3 = ease(tEng3);
      drawCalloutArc(g, [1118, 256], [1515, 318], {bend: -0.12, color: P.cyan, st: 2.0, a: a3 * 0.85, t: tEng3, glow: 6});
      safeText(g, 'Avg Spend in a Typical Store', 1530, 344, 23, 'anchor', {color: P.cyan, a: a3, weight: 700});
    }

    // ---- MIDDLE STAGE: Tsitsiklis's Exact $1,000 Lecture-Board Check (y = 398..668) ----
    if (tBoardNums > 0.005) {
      g.line([170, 386, 1750, 386], P.axis, 1.3, ease(tBoardNums) * 0.48);
    }

    // Left Pier (cx = 390): Exact 10 Bookstore Icons (2 rows x 5 cols) -> E[N] = 10
    if (tTenStores > 0.005) {
      const aTen = ease(tTenStores);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 5; c++) {
          const idx = r * 5 + c;
          const pB = ease(clamp(tTenStores * 1.5 - idx * 0.05));
          if (pB <= 0.01) continue;
          const bx = 250 + c * 70;
          const by = 456 + r * 62;
          drawOpenBook(g, bx, by, 21, P.gold, {a: pB * 0.94, glow: 8, fillAlpha: 0.24});
        }
      }
      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{N}] = \\textcolor{${P.gold}}{10}`, 390, 608, 38, 'formula', {
        color: P.white,
        a: clamp(tTenStores * 1.4),
        write: tTenStores,
        glow: 10,
      });
      safeText(g, '10 Bookstores on Average', 390, 654, 20, 'gloss', {color: P.gloss, a: aTen * 0.9});
    }

    // Center-Left Multiplication Sign (x = 685)
    if (tMult > 0.005) {
      g.tex(`\\times`, 672, 512, 46, 'formula', {color: P.white, a: ease(tMult), glow: 8});
    }

    // Center Pier (cx = 925): Exact 1-unit $100 Spend Gauge -> E[X] = $100
    if (tHundred > 0.005) {
      const aH = ease(tHundred);
      // 1-unit luminous cyan horizontal bar (exact 1/10th scale of the 10-segment $1,000 stack!)
      drawQuadBand(g, 835, 486, 1015, 536, {
        fill: P.cyan,
        fill2: P.blue,
        fillAlpha: 0.36,
        line: P.cyan,
        st: 2.6,
        a: aH,
        glow: 12,
        main: true,
      });
      g.tex(`\\textcolor{${P.white}}{\\$100}`, 925, 511, 28, 'formula', {a: aH, glow: 8});
      safeText(g, 'Per Store', 925, 452, 21, 'gloss', {color: P.lightCyan, a: aH * 0.92, weight: 700});
      g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{X}] = \\textcolor{${P.cyan}}{\\$100}`, 925, 608, 38, 'formula', {
        color: P.white,
        a: clamp(tHundred * 1.4),
        write: tHundred,
        glow: 10,
      });
      safeText(g, '$100 Average Spend', 925, 654, 20, 'gloss', {color: P.gloss, a: aH * 0.9});
    }

    // Glowing Zoom Ribbon + Right Pier (cx = 1525): Exact 10 x $100 = $1,000 Stack!
    if (tMult > 0.005) {
      const aM = ease(tMult);
      // Horizontal '=' & glowing funnel flow into 10-unit total stack
      g.tex(`=`, 1170, 512, 46, 'formula', {color: P.gold, a: aM, glow: 10});

      // Exact 10 equal glowing segments (2 rows x 5 bars OR 10 crisp vertical slabs across 1280..1760 = 48px each!)
      const segStartX = 1280;
      const segW = 46;
      const segGap = 2;
      for (let k = 0; k < 10; k++) {
        const pSeg = ease(clamp(tMult * 1.5 - k * 0.045));
        if (pSeg <= 0.01) continue;
        const x0 = segStartX + k * (segW + segGap);
        const segCol = k % 2 === 0 ? P.gold : P.cyan;
        drawQuadBand(g, x0, 466, x0 + segW, 542, {
          fill: segCol,
          fillAlpha: 0.34,
          line: segCol,
          st: 1.8,
          a: pSeg,
          glow: 8,
          main: true,
        });
      }
      drawBrace(g, segStartX, segStartX + 10 * (segW + segGap) - segGap, 454, {
        dir: 'up',
        depth: 14,
        color: P.gold,
        st: 2.0,
        a: aM * 0.9,
        glow: 6,
      });
      g.tex(`10 \\times \\$100`, 1520, 422, 24, 'formula', {color: P.gold, a: aM, glow: 8});

      g.zoomRibbon([segStartX, segStartX + 10 * (segW + segGap) - segGap, 542], [1395, 1645, 584], P.gold, {
        fill2: P.cyan,
        line: P.gold,
        st: 1.6,
        a: aM * 0.85,
        fillAlpha: 0.24,
        t: tMult,
        glow: 6,
      });

      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{Y}] = \\textcolor{${P.gold}}{\\$1{,}000}`, 1520, 616, 42, 'formula', {
        color: P.white,
        a: clamp(tMult * 1.4),
        write: tMult,
        glow: 14,
      });
      safeText(g, 'Expected Weekend Bill', 1520, 662, 20, 'gloss', {color: P.gold, a: aM * 0.92, weight: 700});

      if (tValidated > 0.005) {
        drawCheckMark(g, 1742, 616, 19, P.green, {a: ease(tValidated), glow: 12});
      }
    }

    // ---- LOWER SHAPE-INVARIANCE PROOF STRIP (y = 696..852 << 885) ----
    if (tShapeInv > 0.005) {
      const aSi = ease(tShapeInv);
      const uMorph = ease(tShapeMorph);
      g.line([170, 694, 1750, 694], P.green, 1.5, aSi * 0.52);

      // Left mini shape-morphing N PMF (narrow vs wide, SAME exact mean fulcrum!)
      const axL = createAxes2D({
        x0: 270,
        x1: 680,
        y0: 816,
        y1: 726,
        xRange: [0, 6],
        yRange: [0, 0.55],
      });
      g.line([axL.x0, axL.y0, axL.x1, axL.y0], P.axis, 1.6, aSi * 0.78);
      // Shape A (peaked around 3) vs Shape B (symmetric wide U-bimodal, BOTH exact mean 3.0!)
      const shapeA = [0.02, 0.08, 0.22, 0.36, 0.22, 0.08, 0.02];
      const shapeB = [0.20, 0.16, 0.09, 0.10, 0.09, 0.16, 0.20];
      for (let k = 0; k <= 6; k++) {
        const h = mix(shapeA[k], shapeB[k], uMorph);
        drawStem(g, axL, k, h, P.gold, {a: aSi * 0.9, st: 3.4, dotR: 4.5, glow: 6});
      }
      drawFulcrum(g, axL.px(3), axL.y0, {w: 22, h: 16, color: P.green, a: aSi, glow: 10});
      g.tex(`\\text{Same } \\textcolor{${P.gold}}{\\mathbb{E}[N]}`, axL.px(3), 846, 20, 'formula', {color: P.gloss, a: aSi});

      // Center Anchor
      safeText(g, 'Distribution-Shape Invariant', 960, 762, 26, 'anchor', {
        color: P.green,
        a: aSi,
        weight: 700,
      });
      safeText(g, 'Only the Averages Enter', 960, 806, 22, 'gloss', {
        color: P.gloss,
        a: aSi * 0.92,
      });

      // Right mini shape-morphing X PDF (unimodal vs bimodal, SAME exact mean fulcrum at 0!)
      const axR = createAxes2D({
        x0: 1240,
        x1: 1650,
        y0: 816,
        y1: 726,
        xRange: [-3, 3],
        yRange: [0, 0.62],
      });
      g.line([axR.x0, axR.y0, axR.x1, axR.y0], P.axis, 1.6, aSi * 0.78);
      const xPdfFn = (x: number) => {
        const uni = normalPdf(x, 0, 0.72);
        const bi = 0.5 * normalPdf(x, -1.35, 0.45) + 0.5 * normalPdf(x, 1.35, 0.45);
        return mix(uni, bi, uMorph);
      };
      drawAreaUnder(g, axR, xPdfFn, -2.9, 2.9, P.cyan, {
        fillAlpha: 0.25,
        a: aSi,
        steps: 44,
        lineColor: P.cyan,
        st: 2.6,
        glow: 8,
      });
      drawFulcrum(g, axR.px(0), axR.y0, {w: 22, h: 16, color: P.green, a: aSi, glow: 10});
      g.tex(`\\text{Same } \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, axR.px(0), 846, 20, 'formula', {color: P.gloss, a: aSi});
    }
  },

  // =========================================================================
  // s40: Tsitsiklis's Harvard Friends Teaser — Why Variance Is the Real Prize
  // frames=3659, speechFrames=3563, holdFrames=0, maxAnimFinish<=3548
  // (ZERO "Act 6", ZERO "Next:" bumpers!)
  // =========================================================================
  s40_harvard_friends_teaser: (g, b) => {
    const intro = b.intro(0.5);
    const tBillCarry = onAt(b, 38, 66); // SEG 01: "thousand dollar bill ... MIT dry humor[38..336]"
    const tHumorTag = onAt(b, 433, 72); // SEG 02: "not going to impress your Harvard friends[433..714]"
    const tMeanEq = onAt(b, 844, 72); // SEG 03: "E[Y] = E[N] * E[X] lucky cases[844..1123]"
    const tNaiveAvg = onAt(b, 1154, 72); // SEG 04: "naive reasoning on the average guesses right[1154..1372]"
    const tVarPivot = onAt(b, 1484, 78); // SEG 05: "guessing the variance of weekend spending[1484..1656]"
    const tCand1 = onAt(b, 1787, 72); // SEG 06: "var(N) * var(X)[1787..1920]"
    const tCand2 = onAt(b, 1940, 72); // "or E[N] * var(X)[1940..2050]"
    const tDeeper = onAt(b, 2057, 66); // "or something deeper[2057..2106]"
    const tCrash = onAt(b, 2221, 72); // SEG 07: "naive guessing crashes hard[2221..2300]"
    const tUnitsFail = onAt(b, 2316, 66); // "even dimensional units fail[2316..2392]"
    const tImpress = onAt(b, 2520, 72); // SEG 08: "derive exact variance of random sum ... impress them[2520..2774]"
    const tLtvSwap = onAt(b, 2860, 78); // SEG 09: "Law of Total Variance conquers var(Y)[2860..3126]"
    const tTwoTerm = onAt(b, 3233, 72); // SEG 10: "two term decomposition[3233..3330]"
    const tSwings = onAt(b, 3347, 72); // "store count swings[3347..3410]"
    const tPerStore = onAt(b, 3451, 72); // "per store randomness[3451..3536]" (finishes 3523 <= 3548!)

    const [hdr1Out, hdr2In] = phaseSwap(tVarPivot);
    const [guessOut, ltvIn] = phaseSwap(tLtvSwap);
    const [c1White, c1Coral] = crossfade(tCrash);

    // ---- Top Minimalist Header (NO "Act 6", NO "Next:", NO early variance spoiler!) ----
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'MIT Dry Humor  ·  The Intuitive Mean', 960, 54, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Why Variance Is the Real Prize', 960, 54, 35, 'anchor', {
        color: P.purple,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT STAGE (glides smoothly from center x=960 -> left x=460 as Variance claims spotlight!) ----
    const leftDim = mix(1.0, 0.44, ease(tVarPivot));
    const lx = mix(960, 460, ease(tVarPivot));

    if (tBillCarry > 0.005) {
      const aBc = ease(tBillCarry) * leftDim;
      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{Y}] = \\textcolor{${P.gold}}{\\$1{,}000}`, lx, 186, 40, 'formula', {
        color: P.white,
        a: clamp(tBillCarry * 1.4) * leftDim,
        write: tBillCarry,
        glow: 10 * leftDim,
      });
      safeText(g, 'Expected Weekend Bill', lx, 240, 21, 'gloss', {color: P.gloss, a: aBc * 0.9});
    }

    if (tHumorTag > 0.005) {
      const aHt = ease(tHumorTag) * leftDim;
      drawGlowDot(g, lx - 148, 336, 4.0, P.gold, {a: aHt * 0.8, glow: 6});
      drawGlowDot(g, lx + 148, 336, 4.0, P.gold, {a: aHt * 0.8, glow: 6});
      safeText(g, 'Hard to Brag About', lx, 336, 23, 'anchor', {color: P.gold, a: aHt, weight: 700});
    }

    if (tMeanEq > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\;=\\; \\mathbb{E}[\\textcolor{${P.gold}}{N}]\\,\\mathbb{E}[\\textcolor{${P.cyan}}{X}]`,
        lx,
        462,
        40,
        'formula',
        {color: P.white, a: clamp(tMeanEq * 1.4) * leftDim, write: tMeanEq, glow: 10 * leftDim},
      );
    }

    if (tNaiveAvg > 0.005) {
      const aNa = ease(tNaiveAvg) * leftDim;
      drawBrace(g, lx - 230, lx + 230, 506, {dir: 'down', depth: 15, color: P.green, st: 2.0, a: aNa, glow: 6});
      safeText(g, 'Intuitive on the Average', lx, 558, 25, 'anchor', {color: P.green, a: aNa, weight: 700});
      safeText(g, 'Lucky Case for Naive Guessing', lx, 598, 20, 'gloss', {color: P.gloss, a: aNa * 0.9});
      drawCheckMark(g, lx, 668, 18, P.green, {a: aNa, glow: 8 * leftDim});
    }

    // ---- CENTER VERTICAL DIVIDER & RIGHT STAGE (cx = 1380): Variance Frontier ----
    if (tVarPivot > 0.005) {
      const aVp = ease(tVarPivot);
      const rx = 1380;
      g.line([920, 122, 920, 836], P.axis, 1.4, aVp * 0.55, false, false, true);

      // Persistent Right Hero Title: var(Y) = ? (phaseSwaps cleanly into LTV Blueprint when conquered!)
      if (guessOut > 0.005) {
        g.tex(`\\operatorname{var}(\\textcolor{${P.gold}}{Y}) \\;=\\; \\textcolor{${P.purple}}{?}`, rx, 192, 48, 'formula', {
          color: P.white,
          a: clamp(tVarPivot * 1.4) * guessOut,
          write: tVarPivot,
          glow: 14,
        });

        // Candidate 1: var(N) * var(X) -> smooth crossfade to coral + diagonal slash
        if (tCand1 > 0.005) {
          const a1 = clamp(tCand1 * 1.4) * guessOut;
          if (c1White > 0.01) {
            g.tex(
              `\\operatorname{var}(\\textcolor{${P.gold}}{N})\\,\\operatorname{var}(\\textcolor{${P.cyan}}{X})\\;\\;?`,
              rx,
              318,
              36,
              'formula',
              {color: P.white, a: a1 * c1White, write: tCand1, glow: 8},
            );
          }
          if (c1Coral > 0.01) {
            g.tex(
              `\\operatorname{var}(\\textcolor{${P.coral}}{N})\\,\\operatorname{var}(\\textcolor{${P.coral}}{X})\\;\\;?`,
              rx,
              318,
              36,
              'formula',
              {color: P.coral, a: a1 * c1Coral, glow: 8},
            );
            drawSlashCancel(g, rx - 155, 344, rx + 155, 292, P.coral, {t: tCrash, st: 3.6, a: guessOut, glow: 10});
          }
        }

        // Candidate 2: E[N] * var(X) -> smooth crossfade to coral + diagonal slash
        if (tCand2 > 0.005) {
          const a2 = clamp(tCand2 * 1.4) * guessOut;
          if (c1White > 0.01) {
            g.tex(
              `\\mathbb{E}[\\textcolor{${P.gold}}{N}]\\,\\operatorname{var}(\\textcolor{${P.cyan}}{X})\\;\\;?`,
              rx,
              418,
              36,
              'formula',
              {color: P.white, a: a2 * c1White, write: tCand2, glow: 8},
            );
          }
          if (c1Coral > 0.01) {
            g.tex(
              `\\mathbb{E}[\\textcolor{${P.coral}}{N}]\\,\\operatorname{var}(\\textcolor{${P.coral}}{X})\\;\\;?`,
              rx,
              418,
              36,
              'formula',
              {color: P.coral, a: a2 * c1Coral, glow: 8},
            );
            drawSlashCancel(g, rx - 145, 444, rx + 145, 392, P.coral, {t: tCrash, st: 3.6, a: guessOut, glow: 10});
          }
        }

        // Candidate 3: Something Deeper!
        if (tDeeper > 0.005) {
          safeText(g, 'Or Something Deeper?', rx, 514, 30, 'anchor', {
            color: P.purple,
            a: ease(tDeeper) * guessOut,
            weight: 700,
          });
        }

        // SEG 07: Naive guessing & dimensional units crash
        if (tUnitsFail > 0.005) {
          const aUf = ease(tUnitsFail) * guessOut;
          drawCross(g, rx - 242, 594, 13, P.coral, {st: 3.0, a: aUf, glow: 8});
          safeText(g, 'Naive Guesses & Units Crash Hard', rx + 16, 594, 24, 'anchor', {
            color: P.coral,
            a: aUf,
            weight: 700,
          });
        }

        // SEG 08: Exact variance of a random sum impresses everyone!
        if (tImpress > 0.005) {
          const aIm = ease(tImpress) * guessOut;
          g.line([1040, 660, 1720, 660], P.gold, 1.8, aIm * 0.65, false, false, false, 6);
          safeText(g, 'Exact Random-Sum Variance', rx, 718, 29, 'anchor', {
            color: P.gold,
            a: aIm,
            weight: 700,
          });
          safeText(g, 'Worth Sharing Beyond Intuition', rx, 764, 22, 'gloss', {
            color: P.gloss,
            a: aIm * 0.92,
          });
        }
      }

      // ---- SEG 09-10 CLIMAX: Law of Total Variance Blueprint Opening (ltvIn!) ----
      if (ltvIn > 0.005) {
        safeText(g, 'Law of Total Variance Blueprint', rx, 166, 27, 'anchor', {
          color: P.gold,
          a: ltvIn,
          weight: 700,
        });
        g.tex(
          `\\operatorname{var}(\\textcolor{${P.gold}}{Y}) \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[Y \\mid N]\\bigr)}`,
          rx,
          262,
          34,
          'formula',
          {color: P.white, a: ltvIn, glow: 14},
        );

        // Two luminous Bezier channels descending to twin physical-intuition previews (SEG 10!)
        if (tTwoTerm > 0.005) {
          const aTt = ease(tTwoTerm) * ltvIn;
          drawCalloutArc(g, [1295, 314], [1160, 444], {
            bend: 0.16,
            color: P.purple,
            st: 2.8,
            a: aTt,
            t: tTwoTerm,
            glow: 10,
          });
          drawCalloutArc(g, [1565, 314], [1600, 444], {
            bend: -0.16,
            color: P.green,
            st: 2.8,
            a: aTt,
            t: tTwoTerm,
            glow: 10,
          });
        }

        // Right Channel Preview (cx = 1600): Store-Count Swings (SEG 10 "store count swings[3347]")
        if (tSwings > 0.005) {
          const aSw = ease(tSwings) * ltvIn;
          const sx = 1600;
          const sy = 562;
          drawRing(g, sx, sy, 96, P.green, {st: 2.0, a: aSw * 0.52, glow: 8, segs: 48});
          const axSw = createAxes2D({
            x0: sx - 68,
            x1: sx + 68,
            y0: sy + 42,
            y1: sy - 42,
            xRange: [0, 4],
            yRange: [0, 0.34],
          });
          g.line([axSw.x0, axSw.y0, axSw.x1, axSw.y0], P.axis, 1.5, aSw * 0.78);
          STORE_PMF_N.slice(0, 5).forEach((p, k) => {
            drawStem(g, axSw, k, p, P.gold, {a: aSw * 0.94, st: 3.4, dotR: 4.5, glow: 8});
          });
          safeText(g, 'Store-Count Swings', sx, 704, 24, 'anchor', {color: P.green, a: aSw, weight: 700});
          g.tex(`\\operatorname{var}(\\mathbb{E}[Y \\mid N])`, sx, 752, 23, 'formula', {color: P.green, a: aSw * 0.95});
        }

        // Left Channel Preview (cx = 1160): Per-Store Randomness (SEG 10 "per store randomness[3451]")
        if (tPerStore > 0.005) {
          const aPs = ease(tPerStore) * ltvIn;
          const px = 1160;
          const py = 562;
          drawRing(g, px, py, 96, P.purple, {st: 2.0, a: aPs * 0.52, glow: 8, segs: 48});
          const axPs = createAxes2D({
            x0: px - 68,
            x1: px + 68,
            y0: py + 42,
            y1: py - 42,
            xRange: [-2.6, 2.6],
            yRange: [0, 0.56],
          });
          g.line([axPs.x0, axPs.y0, axPs.x1, axPs.y0], P.axis, 1.5, aPs * 0.78);
          drawAreaUnder(g, axPs, (x) => normalPdf(x, 0, 0.85), -2.4, 2.4, P.purple, {
            fill2: P.cyan,
            fillAlpha: 0.32,
            a: aPs,
            steps: 36,
            lineColor: P.purple,
            st: 2.8,
            glow: 10,
          });
          safeText(g, 'Per-Store Randomness', px, 704, 24, 'anchor', {color: P.purple, a: aPs, weight: 700});
          g.tex(`\\mathbb{E}[\\operatorname{var}(Y \\mid N)]`, px, 752, 23, 'formula', {color: P.purple, a: aPs * 0.95});
        }
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
