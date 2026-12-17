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
  drawSurfaces3D,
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
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L20 Act 3
// (Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Deterministic PRNG for voter field and cargo stream layouts (zero nondeterminism). */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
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

/** Clean horizontal & optional vertical axis with generous +28px arrowhead clearance past rightmost tick. */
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
  {w = 26, h = 18, color = P.gold as string, fillAlpha = 0.34, a = 1, glow = 10} = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.2, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 3.8, P.white, {a: clamp(a * 0.95), glow: glow * 0.7});
}

/** Pure-poly horizontal proportional bar (ZERO g.rect()!). */
function drawHBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.34,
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
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.2, a * 0.92, false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.4, a * 0.52, false, false, false, glow * 0.3);
  g.line([x1, yT, x1, yB], color, 2.8, a * 0.96, false, true, false, glow);
  g.line([x0, yT, x0, yB], color, 1.8, a * 0.72, false, false, false, 0);
}

/** Precision 3B1B caliper measuring horizontal span [xLeft, xRight] at height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 10,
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

/** Pure-poly glowing diamond crate icon (ZERO g.rect()!). */
function drawCargoPacket(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {a = 1, glow = 8}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || r <= 0.5) return;
  const pts: Point[] = [
    [cx, cy - r],
    [cx + r * 1.08, cy - r * 0.32],
    [cx + r * 1.08, cy + r * 0.55],
    [cx, cy + r],
    [cx - r * 1.08, cy + r * 0.55],
    [cx - r * 1.08, cy - r * 0.32],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.42, line: color, st: 1.7, a: clamp(a), glow, main: false});
  g.line([cx - r * 1.04, cy - r * 0.3, cx, cy + r * 0.18], P.white, 1.1, a * 0.55);
  g.line([cx + r * 1.04, cy - r * 0.3, cx, cy + r * 0.18], P.white, 1.1, a * 0.55);
  g.line([cx, cy + r * 0.18, cx, cy + r], P.white, 1.1, a * 0.45);
}

/** Minimalist geometric cargo airplane silhouette (100% pure g.poly / g.path, ZERO g.rect()!). */
function drawCargoAirplane(
  g: Stage,
  cx: number,
  cy: number,
  scale: number,
  {a = 1, loadFill = 0, glow = 10}: {a?: number; loadFill?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const S = (dx: number, dy: number): Point => [cx + dx * scale, cy + dy * scale];

  // Swept vertical tail fin (back-left)
  const tailFin: Point[] = [
    S(-190, -24),
    S(-228, -94),
    S(-182, -94),
    S(-128, -28),
  ];
  g.poly(tailFin, {fill: P.blue, fillAlpha: 0.24, line: P.lightCyan, st: 2.2, a, glow: glow * 0.6, main: true});

  // Main wide-body cargo fuselage polygon
  const fuselage: Point[] = [
    S(-204, -18),
    S(-132, -32),
    S(98, -32),
    S(152, -24),
    S(204, -4),
    S(222, 12),
    S(208, 26),
    S(142, 32),
    S(-136, 30),
    S(-198, 12),
  ];
  g.poly(fuselage, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.16, line: P.cyan, st: 2.8, a, glow, main: true});

  // Translucent cargo hold interior fill rising smoothly with loaded packages (pure polygon!)
  const lf = clamp(loadFill);
  if (lf > 0.01) {
    const xFillEnd = mix(-116, 118, lf);
    const holdPoly: Point[] = [
      S(-116, -20),
      S(xFillEnd, -20),
      S(xFillEnd, 22),
      S(-116, 22),
    ];
    g.poly(holdPoly, {fill: P.cyan, fill2: P.lightCyan, fillAlpha: 0.34, st: 0, a: a * 0.92, main: false});
    // Crisp structural ribs inside loaded cargo hold
    const ribCount = 8;
    for (let i = 1; i < ribCount; i++) {
      const rx = mix(-116, 118, i / ribCount);
      if (rx < xFillEnd - 4) {
        const pTop = S(rx, -19);
        const pBot = S(rx, 21);
        g.line([pTop[0], pTop[1], pBot[0], pBot[1]], P.lightCyan, 1.3, a * 0.55);
      }
    }
  }

  // Swept forward wing silhouette + engine nacelle outline
  const wing: Point[] = [
    S(-28, 4),
    S(48, 4),
    S(-24, 58),
    S(-66, 54),
  ];
  g.poly(wing, {fill: P.cyan, fillAlpha: 0.22, line: P.lightCyan, st: 2.2, a, glow: glow * 0.5, main: true});

  // Cockpit visor slit + nose beacon
  const cockpit: Point[] = [
    S(146, -16),
    S(178, -6),
    S(174, 2),
    S(142, -6),
  ];
  g.poly(cockpit, {fill: P.gold, fillAlpha: 0.58, line: P.gold, st: 1.5, a, glow: 6, main: false});
  const nose = S(220, 12);
  drawGlowDot(g, nose[0], nose[1], 3.8, P.gold, {a: a * 0.9, glow: 8});
}

// ============================================================================
// Precomputed Deterministic Geometry Datasets
// ============================================================================

// --- s17: 18 Representative Cargo Packets Streaming Uniform[5, 50] -> Airplane ---
type CargoToken = {w: number; phase: number; lane: number};
const S17_PACKETS: readonly CargoToken[] = (() => {
  const rng = makeRng(604117);
  const out: CargoToken[] = [];
  for (let i = 0; i < 18; i++) {
    out.push({
      w: 7 + rng() * 41,
      phase: i / 18,
      lane: (rng() - 0.5) * 44,
    });
  }
  return out;
})();

// --- s19: Deterministic Population Voter Orbs Strictly Inside Population Ellipse ---
type VoterOrb = {x: number; y: number; yes: boolean; sampled: boolean; order: number};
const S19_VOTERS: readonly VoterOrb[] = (() => {
  const rng = makeRng(604119);
  const out: VoterOrb[] = [];
  const cols = 15;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const u = (c + 0.5) / cols;
      const v = (r + 0.5) / rows;
      const cx = mix(155, 885, u) + (rng() - 0.5) * 22;
      const cy = mix(228, 602, v) + (rng() - 0.5) * 18;
      // Keep 100% of voter orbs strictly inside the elliptical population boundary (rx=392, ry=204)
      const nx = (cx - 520) / 356;
      const ny = (cy - 415) / 176;
      if (nx * nx + ny * ny > 0.96) continue;
      const yes = rng() < 0.44;
      const sampled = idx % 7 === 2 || idx % 11 === 5;
      out.push({x: cx, y: cy, yes, sampled, order: rng()});
    }
  }
  return out;
})();

// --- s20: 3D Standardization Funnel Exact Analytical Parametric Profile ---
// Depth v in [0, 1]:
//   v = 0.0: Raw sample fraction M_n shifted to center mu_0 = +1.15, narrow spread sig_0 = 0.54
//   v = 0.5: Centered & scaled S_n - nf at center 0, wide spread sig_mid = 1.38
//   v = 1.0: Standardized unit normal Z_n -> Z centered at 0, unit spread sig_1 = 1.00
function s20Center(v: number): number {
  const u = clamp(v);
  if (u <= 0.48) return mix(1.15, 0.0, ease(u / 0.48));
  return 0.0;
}

function s20Spread(v: number): number {
  const u = clamp(v);
  if (u <= 0.48) return mix(0.54, 1.38, ease(u / 0.48));
  return mix(1.38, 1.0, ease((u - 0.48) / 0.52));
}

function s20HeightScale(v: number): number {
  // Visual peak height scales smoothly while preserving unmistakable bell geometry
  const sig = s20Spread(v);
  return 1.65 / Math.pow(sig, 0.58);
}

function s20FunnelZ(x: number, v: number): number {
  const mu = s20Center(v);
  const sig = s20Spread(v);
  const z = (x - mu) / sig;
  return s20HeightScale(v) * Math.exp(-0.5 * z * z);
}

// Cutoff z_c in standardized units along the funnel (corresponds to |M_n - f| = 0.01 -> |Z_n| = 0.01*sqrt(n)/sigma)
const S20_ZC = 1.85;
function s20CutoffX(v: number, sign: 1 | -1): number {
  return s20Center(v) + sign * S20_ZC * s20Spread(v);
}

// ============================================================================
// ACT 3 SCENES — s17_package_shipping_setup .. s24_conservative_bound_resolution
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s17: Cargo Plane Shipping — One Hundred Uniform[5, 50] Packages (§5.4 Ex. 5.5)
  // frames=3970, speechFrames=3931, maxAnimFinish<=3905
  // --------------------------------------------------------------------------
  s17_package_shipping_setup: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all settle <= 3880 << 3910!)
    const tEx55 = onAt(b, 448, 66); // SEG 02: "Example[448] Five Point Five"
    const tLoad = onAt(b, 577, 130); // SEG 02: "one[577] hundred packages"
    const tPlane = onAt(b, 666, 84); // SEG 02: "a[666] cargo[684] airplane[698]"
    const tWeights = onAt(b, 828, 84); // SEG 03: "X[828] sub one through X sub one hundred"
    const tUnif = onAt(b, 1110, 96); // SEG 04: "uniformly[1110] distributed"
    const tRange5 = onAt(b, 1226, 66); // SEG 04: "five[1226] pounds"
    const tRange50 = onAt(b, 1319, 66); // SEG 04: "fifty[1319] pounds"
    const tLimit = onAt(b, 1520, 84); // SEG 05: "three[1520] thousand pounds"
    const tProbQ = onAt(b, 1906, 96); // SEG 06: "S[1906] sub one hundred exceeds three thousand"
    const tConvPain = onAt(b, 2324, 96); // SEG 07: "convolving[2324] a uniform PDF ... 100 times"
    const tSplinter = onAt(b, 2684, 90); // SEG 08: "splinter[2684] into a hundred degree 99 segments"
    const tCltPivot = onAt(b, 2944, 72); // SEG 09: "CLT[2944] we need only two elementary numbers"
    const tMu = onAt(b, 3253, 96); // SEG 10: "mean[3253] is (5 + 50)/2 = 27.5"
    const tVarExpr = onAt(b, 3557, 90); // SEG 11: "variance[3557] is 45^2 / 12"
    const tVarVal = onAt(b, 3756, 84); // SEG 11: "equal[3756] to 168.75" (finishes 3840 << 3910!)

    // Bounded package stream clock settles 100% by f = 3560 (410f static tail -> 60f shimmer = 0!)
    const uStream = ease(onAt(b, 607, 2950));

    // ---- Top Minimalist Header (clean phaseSwap on Example 5.5) ----
    const [hdr1Out, hdr2In] = phaseSwap(tEx55);
    if (intro > 0.008 && hdr1Out > 0.008) {
      safeText(g, 'Applied CLT  ·  Section 5.4', 960, 52, 34, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Cargo Plane Shipping  ·  Example 5.5', 960, 52, 34, 'anchor', {
        color: P.cyan,
        a: hdr2In,
        weight: 700,
      });
    }

    // Center vertical hairline separating Left Geometric Stage from Right Moments Column
    g.line([1066, 118, 1066, 836], P.axis, 1.3, intro * 0.48, false, false, true);

    // ---- UPPER-LEFT HERO STAGE (x = 120..1010, y = 136..444): Cargo Plane + Balance Axis ----
    const axScale = createAxes2D({
      x0: 140,
      x1: 960,
      y0: 416,
      y1: 150,
      xRange: [0, 3400],
      yRange: [0, 1],
    });

    if (tPlane > 0.008 || tLoad > 0.008) {
      const aStage = Math.max(ease(tPlane), ease(tLoad) * 0.7);
      // Clean balance weight axis rated to 3,000+ lbs
      drawCleanAxes(g, axScale, {
        a: aStage,
        xTicks: [0, 1000, 2000, 3000],
        yTicks: [],
        showY: false,
        xFmt: v => (v === 0 ? '0' : `${v.toLocaleString('en-US')}`),
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 28,
      });
      safeText(g, 'lbs', 1018, axScale.y0 + 26, 20, 'gloss', {color: P.gloss, a: aStage * 0.85});

      // Cargo Airplane Silhouette hovering cleanly atop balance fulcrum
      const planeA = ease(tPlane);
      const loadFill = mix(0.08, 0.86, ease(onAt(b, 698, 1100)));
      const loadLbs = mix(400, 2750, ease(onAt(b, 698, 1100)));
      drawCargoAirplane(g, 535, 256, 1.05, {a: planeA, loadFill, glow: 12});

      // Glowing golden balance needle & fulcrum tracking accumulated total weight S_100
      const pxLoad = axScale.px(loadLbs);
      drawFulcrum(g, pxLoad, axScale.y0, {w: 22, h: 16, color: P.gold, a: planeA * 0.9, glow: 8});
      g.line([535, 314, pxLoad, axScale.y0 - 4], P.gold, 1.8, planeA * 0.48, false, false, true);

      // Compact package counter badge floating cleanly above fuselage (clear of tail fin & 3,000 lbs)
      if (tLoad > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{n = 100}\\;\\text{packages}`, 535, 130, 26, 'formula', {
          color: P.white,
          a: ease(tLoad),
          glow: 8,
        });
      }

      // Coral Safe Cargo Limit Beam at 3,000 lbs (SEG 05)
      if (tLimit > 0.008) {
        const aLim = ease(tLimit);
        const xLim = axScale.px(3000);
        const yTopLim = mix(axScale.y0, 148, aLim);
        // Translucent coral danger zone past 3,000 lbs (pure g.poly!)
        g.poly(
          [
            [xLim, axScale.y0],
            [xLim, 152],
            [axScale.x1 + 12, 152],
            [axScale.x1 + 12, axScale.y0],
          ],
          {fill: P.coral, fillAlpha: 0.14 * aLim, st: 0, a: aLim, main: false},
        );
        g.line([xLim, axScale.y0, xLim, yTopLim], P.coral, 3.6, aLim, false, true, false, 14);
        drawGlowDot(g, xLim, axScale.y0, 6.2, P.coral, {a: aLim, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{3{,}000\\text{ lbs}}`, xLim - 8, 128, 25, 'formula', {
          a: aLim,
          glow: 10,
        });
      }
    }

    // ---- LOWER-LEFT STAGE (x = 140..960, y = 528..770): Flat Uniform[5, 50] Weight PDF ----
    const axU = createAxes2D({
      x0: 140,
      x1: 960,
      y0: 760,
      y1: 560,
      xRange: [0, 56],
      yRange: [0, 0.03],
    });

    if (tUnif > 0.008) {
      const aU = ease(tUnif);
      drawCleanAxes(g, axU, {
        a: aU,
        xTicks: [0, 5, 27.5, 50],
        yTicks: [],
        showY: false,
        xFmt: v => (v === 27.5 ? '27.5' : String(v)),
        tickSize: 20,
        tickOffset: 34,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{x}`, axU.x1 + 48, axU.y0, 24, 'formula', {a: aU});

      const x5 = axU.px(5);
      const x50 = axU.px(50);
      const yFlat = axU.py(1 / 45);
      const curY = mix(axU.y0, yFlat, aU);

      // Filled Uniform[5, 50] cyan density plateau (pure g.poly!)
      g.poly(
        [
          [x5, axU.y0],
          [x5, curY],
          [x50, curY],
          [x50, axU.y0],
        ],
        {fill: P.cyan, fill2: P.blue, fillAlpha: 0.24, st: 0, a: aU, main: true},
      );
      g.line([x5, curY, x50, curY], P.cyan, 3.6, aU, false, true, false, 12);
      g.line([x5, axU.y0, x5, curY], P.cyan, 2.2, aU * 0.85, false, false, true);
      g.line([x50, axU.y0, x50, curY], P.cyan, 2.2, aU * 0.85, false, false, true);
      g.tex(`\\textcolor{${P.lightCyan}}{\\frac{1}{45}}`, x5 - 32, yFlat, 23, 'formula', {a: aU, glow: 6});

      // Highlight endpoints 5 and 50 on spoken cues
      if (tRange5 > 0.008) {
        drawGlowDot(g, x5, axU.y0, 5.5, P.cyan, {a: ease(tRange5), glow: 10});
      }
      if (tRange50 > 0.008) {
        const a50 = ease(tRange50);
        drawGlowDot(g, x50, axU.y0, 5.5, P.cyan, {a: a50, glow: 10});
        // Curly brace showing exact span 50 - 5 = 45 (glows golden when variance 45^2/12 arrives!)
        const [cyanBrA, goldBrA] = crossfade(tVarExpr);
        if (cyanBrA > 0.008) {
          drawBrace(g, x5, x50, yFlat - 16, {
            dir: 'up',
            depth: 18,
            color: P.lightCyan,
            st: 2.2,
            a: a50 * cyanBrA,
            glow: 6,
          });
          g.tex(`\\textcolor{${P.lightCyan}}{\\text{width } = 45}`, (x5 + x50) * 0.5, yFlat - 54, 23, 'formula', {
            a: a50 * cyanBrA,
            glow: 6,
          });
        }
        if (goldBrA > 0.008) {
          drawBrace(g, x5, x50, yFlat - 16, {
            dir: 'up',
            depth: 18,
            color: P.gold,
            st: 2.8,
            a: a50 * goldBrA,
            glow: 12,
          });
          g.tex(`\\textcolor{${P.gold}}{\\text{width } = 45}`, (x5 + x50) * 0.5, yFlat - 54, 24, 'formula', {
            a: a50 * goldBrA,
            glow: 10,
          });
        }
      }

      // Luminous cyan cargo packets streaming gracefully upward from Uniform[5, 50] into cargo airplane!
      const streamFade = offAt(b, 3420, 90);
      if (streamFade > 0.008) {
        for (const pkt of S17_PACKETS) {
          const loc = (uStream * 4.5 + pkt.phase) % 1;
          const pA = Math.sin(loc * Math.PI) * aU * streamFade * 0.92;
          if (pA <= 0.02) continue;
          const xStart = axU.px(pkt.w);
          const yStart = yFlat + 16;
          const xEnd = 535 + pkt.lane;
          const yEnd = 272;
          const om = 1 - loc;
          const c1x = xStart;
          const c1y = mix(yStart, yEnd, 0.45);
          const c2x = mix(xStart, xEnd, 0.72);
          const c2y = mix(yStart, yEnd, 0.78);
          const bx =
            om * om * om * xStart +
            3 * om * om * loc * c1x +
            3 * om * loc * loc * c2x +
            loc * loc * loc * xEnd;
          const by =
            om * om * om * yStart +
            3 * om * om * loc * c1y +
            3 * om * loc * loc * c2y +
            loc * loc * loc * yEnd;
          drawCargoPacket(g, bx, by, 7.5, P.cyan, {a: pA, glow: 8});
        }
      }

      // Golden mean fulcrum at mu = 27.5 lbs (SEG 10)
      if (tMu > 0.008) {
        const aM = ease(tMu);
        const xMu = axU.px(27.5);
        g.line([xMu, axU.y0, xMu, yFlat], P.gold, 2.4, aM * 0.85, false, false, true, 8);
        drawFulcrum(g, xMu, axU.y0, {w: 20, h: 13, color: P.gold, a: aM, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{\\mu = 27.5}`, xMu, axU.y0 + 70, 24, 'formula', {
          a: aM,
          glow: 10,
        });
      }
    }

    // ---- RIGHT DERIVATION COLUMN (rx = 1472) ----
    const rx = 1472;

    if (tWeights > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X_1, X_2, \\dots, X_{100}} \\;\\text{ i.i.d.}`,
        rx,
        166,
        32,
        'formula',
        {color: P.white, a: clamp(tWeights * 1.4), write: tWeights, glow: 10},
      );
    }

    if (tUnif > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X_i} \\sim \\mathrm{Uniform}[\\textcolor{${P.lightCyan}}{5},\\, \\textcolor{${P.lightCyan}}{50}]`,
        rx,
        242,
        31,
        'formula',
        {color: P.white, a: clamp(tUnif * 1.4), write: tUnif, glow: 8},
      );
    }

    if (tProbQ > 0.008) {
      g.line([1155, 298, 1790, 298], P.axis, 1.3, ease(tProbQ) * 0.55);
      safeText(g, 'Overload Probability Target', rx, 336, 22, 'gloss', {
        color: P.gold,
        a: ease(tProbQ),
        weight: 700,
      });
      g.tex(
        `P\\!\\left(\\textcolor{${P.cyan}}{S_{100}} > \\textcolor{${P.coral}}{3{,}000}\\right)`,
        rx,
        406,
        38,
        'formula',
        {color: P.white, a: clamp(tProbQ * 1.4), write: tProbQ, glow: 12},
      );
    }

    // ---- LOWER RIGHT SLOT (y = 480..806): phaseSwap Exact 100-Fold Convolution -> CLT Two Numbers ----
    const [convOut, cltIn] = phaseSwap(tCltPivot);

    // Phase 1 (SEG 07-08): Tangled 100-Fold Convolution Splinter Warning
    if (tConvPain > 0.008 && convOut > 0.008) {
      const aC = ease(tConvPain) * convOut;
      g.line([1155, 468, 1790, 468], P.axis, 1.3, aC * 0.55);
      safeText(g, 'Exact Convolution Nightmare', rx, 512, 24, 'anchor', {
        color: P.coral,
        a: aC,
        weight: 700,
      });

      g.tex(
        `\\textcolor{${P.purple}}{f_X * f_X * \\cdots * f_X}\\;\\text{ (100-fold)}`,
        rx,
        578,
        28,
        'formula',
        {color: P.white, a: clamp(tConvPain * 1.4) * convOut, write: tConvPain, glow: 8},
      );

      // Stylized splintering piecewise-polynomial knot wave
      if (tSplinter > 0.008) {
        const aSp = ease(tSplinter) * convOut;
        const pts: Point[] = [];
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const px = mix(1180, 1764, u);
          const env = Math.sin(u * Math.PI);
          const jag = Math.sin(i * 2.15) * 18 * env + Math.cos(i * 4.7) * 9 * env;
          pts.push([px, 682 - env * 44 + jag]);
        }
        g.path(pts, P.purple, 2.4, aSp * 0.9, true, false, 8);
        for (let k = 1; k < 12; k++) {
          const kx = mix(1210, 1734, k / 12);
          g.line([kx, 646, kx, 712], P.coral, 1.2, aSp * 0.52, false, false, true);
        }
        drawCross(g, rx, 676, 26, P.coral, {st: 3.4, a: aSp * 0.9, glow: 10});
        safeText(g, '100 Pieces  ·  Degree 99 Polynomials', rx, 756, 22, 'gloss', {
          color: P.coral,
          a: aSp,
          weight: 700,
        });
      }
    }

    // Phase 2 (SEG 09-11): Clean CLT Two Elementary Numbers from One Uniform Package
    if (cltIn > 0.008) {
      g.line([1155, 468, 1790, 468], P.green, 1.6, cltIn * 0.65);
      safeText(g, 'CLT Shortcut  ·  Single-Package Moments', rx, 510, 24, 'anchor', {
        color: P.green,
        a: cltIn,
        weight: 700,
      });

      if (tMu > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\mu} = \\frac{5 + 50}{2} = \\textcolor{${P.gold}}{27.5\\text{ lbs}}`,
          rx,
          602,
          36,
          'formula',
          {color: P.white, a: clamp(tMu * 1.4) * cltIn, write: tMu, glow: 12},
        );
      }

      const [var1Out, var2In] = phaseSwap(tVarVal);
      if (tVarExpr > 0.008 && var1Out > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma^2} = \\frac{45^2}{12}`,
          rx,
          728,
          36,
          'formula',
          {color: P.white, a: clamp(tVarExpr * 1.4) * cltIn * var1Out, write: tVarExpr, glow: 12},
        );
      }
      if (var2In > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma^2} = \\frac{45^2}{12} = \\textcolor{${P.gold}}{168.75}`,
          rx,
          728,
          36,
          'formula',
          {color: P.white, a: cltIn * var2In, glow: 14},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s18: Solving Cargo Overload Risk in Three Clean Lines (§5.4 Ex. 5.5)
  // frames=4139, speechFrames=4100, maxAnimFinish<=4075
  // --------------------------------------------------------------------------
  s18_package_shipping_solution: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all settle <= 4050 << 4079!)
    const tLine1 = onAt(b, 431, 104); // SEG 02: "E[S_100] = 100 * 27.5 = 2,750"
    const tLine2 = onAt(b, 988, 104); // SEG 03: "var(S_100) = 16,875"
    const tLine3 = onAt(b, 1246, 104); // SEG 04: "square root -> sigma_S100 approx 129.9"
    const tBell = onAt(b, 1682, 114); // SEG 05: "approximately normal, mean 2750, sd 129.9"
    const tOverload = onAt(b, 2114, 90); // SEG 06: "overload event S_100 > 3000"
    const tStdSwap = onAt(b, 2274, 72); // SEG 06: "subtracting 2750 and dividing by 129.9"
    const tMargin = onAt(b, 2608, 76); // SEG 07: "excess margin is 250 pounds"
    const tZ192 = onAt(b, 2855, 72); // SEG 07: "equals roughly 1.92"
    const tTailEq = onAt(b, 3148, 90); // SEG 08: "P(Z > 1.92)"
    const tPhiRead = onAt(b, 3418, 96); // SEG 09: "Phi(1.92) = 0.9726"
    const tFinal = onAt(b, 3772, 76); // SEG 10: "gives 0.0274"
    const tPctCall = onAt(b, 3956, 84); // SEG 10: "2.74 percent overload risk" (finishes 4040 << 4079!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Cargo Overload Risk  ·  Three-Line CLT Solution', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- UPPER DERIVATION STAGE (y = 112..362): phaseSwap 3 Scaling Lines -> Standardization -> Result ----
    const [momentsOut, stdIn] = phaseSwap(tStdSwap);

    // Phase 1 (SEG 01-05): Three Clean Moment-Scaling Lines across n = 100
    if (intro > 0.008 && momentsOut > 0.008) {
      const aM = intro * momentsOut;
      g.tex(
        `\\text{Single Package: } \\textcolor{${P.gold}}{\\mu = 27.5},\\; \\textcolor{${P.gold}}{\\sigma^2 = 168.75} \\qquad (\\textcolor{${P.cyan}}{n = 100})`,
        960,
        112,
        24,
        'formula',
        {color: P.gloss, a: aM * 0.94},
      );

      if (tLine1 > 0.008) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.cyan}}{S_{100}}] = 100 \\times 27.5 = \\textcolor{${P.gold}}{2{,}750\\text{ lbs}}`,
          960,
          178,
          34,
          'formula',
          {color: P.white, a: clamp(tLine1 * 1.4) * momentsOut, write: tLine1, glow: 10},
        );
      }
      if (tLine2 > 0.008) {
        g.tex(
          `\\operatorname{var}(\\textcolor{${P.cyan}}{S_{100}}) = 100 \\times 168.75 = \\textcolor{${P.gold}}{16{,}875}`,
          960,
          248,
          34,
          'formula',
          {color: P.white, a: clamp(tLine2 * 1.4) * momentsOut, write: tLine2, glow: 10},
        );
      }
      if (tLine3 > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma_{S_{100}}} = \\sqrt{16{,}875} \\approx \\textcolor{${P.gold}}{129.9\\text{ lbs}}`,
          960,
          318,
          34,
          'formula',
          {color: P.white, a: clamp(tLine3 * 1.4) * momentsOut, write: tLine3, glow: 12},
        );
      }
    }

    // Phase 2 (SEG 06-10): Standardization to z = 1.92 & Final Overload Probability 0.0274
    if (stdIn > 0.008) {
      const [zFormOut, zValIn] = phaseSwap(tZ192);
      if (zFormOut > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{z} = \\frac{\\textcolor{${P.coral}}{3{,}000} - \\textcolor{${P.gold}}{2{,}750}}{\\textcolor{${P.gold}}{129.9}}`,
          960,
          172,
          38,
          'formula',
          {color: P.white, a: stdIn * zFormOut, glow: 12},
        );
      }
      if (zValIn > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{z} = \\frac{\\textcolor{${P.coral}}{3{,}000} - \\textcolor{${P.gold}}{2{,}750}}{\\textcolor{${P.gold}}{129.9}} = \\frac{250}{129.9} \\approx \\textcolor{${P.gold}}{1.92}`,
          960,
          172,
          38,
          'formula',
          {color: P.white, a: stdIn * zValIn, glow: 14},
        );
      }

      // Row 2 (y = 294): phaseSwap P(Z > 1.92) = 1 - Phi(1.92) -> 1 - 0.9726 = 0.0274 (2.74%)
      const [probOut, finalIn] = phaseSwap(tFinal);
      if (tTailEq > 0.008 && probOut > 0.008) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{100}} > \\textcolor{${P.coral}}{3{,}000}) \\approx P(\\textcolor{${P.green}}{Z} > \\textcolor{${P.gold}}{1.92}) = 1 - \\textcolor{${P.green}}{\\Phi(1.92)}`,
          960,
          292,
          35,
          'formula',
          {color: P.white, a: clamp(tTailEq * 1.4) * stdIn * probOut, write: tTailEq, glow: 12},
        );
      }
      if (finalIn > 0.008) {
        g.tex(
          `1 - \\textcolor{${P.green}}{\\Phi(1.92)} = 1 - \\textcolor{${P.green}}{0.9726} = \\textcolor{${P.coral}}{0.0274}\\;\\;(\\textcolor{${P.coral}}{2.74\\%})`,
          960,
          292,
          38,
          'formula',
          {color: P.white, a: stdIn * finalIn, glow: 16},
        );
        g.line([560, 336, mix(560, 1360, ease(tFinal)), 336], P.coral, 2.2, stdIn * finalIn * 0.78, false, false, false, 10);
      }
    }

    // ---- LOWER HERO STAGE (x = 180..1720, y = 418..732): Approximating Bell N(2750, 16875) ----
    if (tBell > 0.008) {
      const aB = ease(tBell);
      const mu = 2750;
      const sig = 129.9038;
      const ax = createAxes2D({
        x0: 190,
        x1: 1710,
        y0: 734,
        y1: 416,
        xRange: [2300, 3220],
        yRange: [0, 0.00345],
      });

      const bellFn = (x: number) => normalPdf(x, mu, sig);

      // Primary S_100 axis
      drawCleanAxes(g, ax, {
        a: aB,
        xTicks: [2350, 2550, 2750, 3000, 3150],
        yTicks: [],
        showY: false,
        xFmt: v => v.toLocaleString('en-US'),
        tickSize: 21,
        tickOffset: 32,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.cyan}}{S_{100}}`, ax.x1 + 58, ax.y0, 24, 'formula', {a: aB});

      // Soft emerald body shading (uniformly spans whole bell before tOverload, then smoothly yields right tail at 3,000!)
      const leftAlpha = mix(0.14, 0.3, ease(tPhiRead));
      const emeraldRight = mix(3210, 3000, ease(tOverload));
      drawShadedUnder(g, ax, bellFn, 2310, emeraldRight, P.green, {
        fill2: P.cyan,
        fillAlpha: leftAlpha,
        a: aB,
        steps: 80,
      });

      // Coral overload tail past 3,000 lbs (SEG 06..10)
      if (tOverload > 0.008) {
        const aOv = ease(tOverload);
        drawShadedUnder(g, ax, bellFn, 3000, 3210, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.56,
          a: aOv,
          steps: 44,
          lineColor: P.coral,
          st: 3.8,
          glow: 14,
        });
      }

      // Main luminous emerald bell outline
      drawCurve2D(g, ax, bellFn, {
        xMin: 2310,
        xMax: 3210,
        color: P.green,
        st: 4.0,
        a: aB,
        t: tBell,
        glow: 14,
        steps: 110,
      });

      // Golden mean beam & fulcrum at 2,750 lbs
      const pxMu = ax.px(mu);
      g.line([pxMu, ax.y0, pxMu, ax.py(bellFn(mu))], P.gold, 2.2, aB * 0.72, false, false, true, 6);
      drawFulcrum(g, pxMu, ax.y0, {w: 20, h: 13, color: P.gold, a: aB, glow: 8});

      // Distribution tag floating cleanly on upper-left open pocket
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(2{,}750,\\; 16{,}875)}`, 396, 444, 27, 'formula', {
        a: aB,
        glow: 10,
      });

      // Sigma caliper at 1 standard deviation (clears cleanly when margin +250 lbs caliper arrives!)
      const sigCalOut = offAt(b, 2550, 48);
      if (sigCalOut > 0.008) {
        const pxSigR = ax.px(mu + sig);
        const yCal = ax.py(bellFn(mu + sig));
        drawCaliper(g, pxMu, pxSigR, yCal, P.gold, {jawH: 8, a: aB * sigCalOut, t: tBell, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{\\sigma \\approx 129.9}`, (pxMu + pxSigR) * 0.5 + 16, yCal - 28, 22, 'formula', {
          a: aB * sigCalOut,
          glow: 6,
        });
      }

      // Vertical coral cutoff marker at 3,000 lbs
      if (tOverload > 0.008) {
        const aOv = ease(tOverload);
        const pxCut = ax.px(3000);
        g.line([pxCut, ax.y0, pxCut, 408], P.coral, 3.0, aOv * 0.92, false, true, true, 10);
        drawGlowDot(g, pxCut, ax.y0, 6.0, P.coral, {a: aOv, glow: 12});
        drawGlowDot(g, pxCut, ax.py(bellFn(3000)), 5.8, P.gold, {a: aOv, glow: 12});
      }

      // Excess Margin +250 lbs golden caliper floating cleanly ABOVE bell shoulder (zero curve touch!)
      if (tMargin > 0.008) {
        const aMg = ease(tMargin);
        const pxCut = ax.px(3000);
        const yMg = 408;
        drawCaliper(g, pxMu, pxCut, yMg, P.gold, {jawH: 9, a: aMg, t: tMargin, st: 2.6, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{+250\\text{ lbs}}`, (pxMu + pxCut) * 0.5, yMg - 28, 24, 'formula', {
          a: aMg,
          glow: 8,
        });
      }

      // Phi(1.92) = 0.9726 anchor cleanly nestled inside emerald shaded interior (SEG 09)
      if (tPhiRead > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\Phi(1.92) = 0.9726}`, ax.px(2666), 664, 25, 'formula', {
          a: ease(tPhiRead),
          glow: 10,
        });
      }

      // Coral callout arc spotlighting the 2.74% overload risk tail (SEG 10)
      if (tPctCall > 0.008) {
        const aPc = ease(tPctCall);
        const pTail: Point = [ax.px(3065), ax.py(bellFn(3065)) + 10];
        drawCalloutArc(g, [1546, 540], pTail, {
          bend: 0.16,
          color: P.coral,
          st: 2.6,
          a: aPc,
          t: tPctCall,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{2.74\\%\\text{ risk}}`, 1564, 514, 28, 'formula', {
          a: aPc,
          glow: 12,
        });
      }

      // Parallel Standardized Z-Axis Ruler cleanly below S_100 ticks (y = 824, bottom ~850 << 885!)
      if (stdIn > 0.008) {
        const yZ = 824;
        g.line([ax.x0, yZ, ax.x1 + 28, yZ], P.gold, 1.8, stdIn * 0.68, true, false);
        g.tex(`\\textcolor{${P.gold}}{Z}`, ax.x1 + 52, yZ, 23, 'formula', {a: stdIn});

        const zMarks: readonly [number, string, boolean][] = [
          [-3, '-3', false],
          [-2, '-2', false],
          [-1, '-1', false],
          [0, '0', false],
          [1, '+1', false],
          [3, '+3', false],
        ];
        for (const [zv, lbl] of zMarks) {
          const sx = ax.px(mu + zv * sig);
          if (sx < ax.x0 + 8 || sx > ax.x1 - 8) continue;
          g.line([sx, yZ - 5, sx, yZ + 5], P.gold, 1.6, stdIn * 0.8);
          safeText(g, lbl, sx, yZ + 25, 20, 'number', {color: P.gold, a: stdIn * 0.88});
        }

        // Exact z = 1.92 beacon drops directly below x = 3,000 once spoken!
        if (tZ192 > 0.008) {
          const aZ = ease(tZ192);
          const sx192 = ax.px(3000);
          g.line([sx192, ax.y0 + 46, sx192, yZ - 6], P.gold, 2.0, aZ * 0.72, false, false, true);
          drawGlowDot(g, sx192, yZ, 6.4, P.gold, {a: aZ, glow: 14});
          safeText(g, '+1.92', sx192, yZ + 26, 22, 'number', {
            color: P.gold,
            a: aZ,
            weight: 700,
          });
        }
      }
    }
  },

  // --------------------------------------------------------------------------
  // s19: Polling Revisited — Challenging Chebyshev's Fifty Thousand
  // frames=4015, speechFrames=3976, maxAnimFinish<=3950
  // --------------------------------------------------------------------------
  s19_polling_revisited_setup: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all settle <= 3940 << 3955!)
    const tPollHdr = onAt(b, 317, 66); // SEG 01: "statistical[317] polling[336]"
    const tPop = onAt(b, 474, 114); // SEG 02: "unknown[474] fraction f of a huge population"
    const tSample = onAt(b, 809, 108); // SEG 03: "n[809] people independently at random"
    const tBern = onAt(b, 1043, 84); // SEG 03: "Bernoulli[1043] variable X sub i"
    const tYes = onAt(b, 1208, 72); // SEG 04: "probability f[1208] ... yes ... 1"
    const tNo = onAt(b, 1490, 72); // SEG 04: "one minus f[1490] ... zero"
    const tMn = onAt(b, 1782, 96); // SEG 05: "M[1782] sub n total yes answers divided by n"
    const tBoss = onAt(b, 2090, 72); // SEG 06: "boss[2090] enforces a strict two parameter contract"
    const tSpec = onAt(b, 2462, 84); // SEG 07: "ninety five percent confidence ... within 1 percentage point"
    const tContract = onAt(b, 2892, 108); // SEG 08: "P(|M_n - f| >= 0.01) <= 0.05"
    const tCheby = onAt(b, 3433, 126); // SEG 09: "Chebyshev's[3433] inequality demanded 50,000 interviews"
    const tSlash = onAt(b, 3839, 96); // SEG 10: "Central Limit Theorem slashes that price tag" (finishes 3935!)

    // ---- Top Minimalist Header (clean phaseSwap on "statistical polling") ----
    const [hdr1Out, hdr2In] = phaseSwap(tPollHdr);
    if (intro > 0.008 && hdr1Out > 0.008) {
      safeText(g, 'Returning to Lecture 19', 960, 52, 34, 'anchor', {
        color: P.white,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Statistical Polling  ·  CLT Challenge', 960, 52, 34, 'anchor', {
        color: P.cyan,
        a: hdr2In,
        weight: 700,
      });
    }

    // Vertical spine separating Voter Field (Left) & Mathematical Contract (Right)
    g.line([960, 122, 960, 672], P.axis, 1.3, intro * 0.48, false, false, true);

    // ---- LEFT STAGE (x = 120..920, y = 136..654): Glowing Voter Population Field ----
    if (tPop > 0.008) {
      const aP = ease(tPop);
      safeText(g, 'Population Field', 520, 152, 26, 'anchor', {
        color: P.lightCyan,
        a: aP,
        weight: 700,
      });
      g.tex(`\\text{unknown fraction } \\textcolor{${P.cyan}}{f}`, 520, 192, 24, 'formula', {
        color: P.gloss,
        a: aP * 0.94,
      });

      // Soft elliptical horizon frame around population (pure closed path, ZERO g.rect()!)
      const ellPts: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const th = (i / 56) * Math.PI * 2;
        ellPts.push([520 + Math.cos(th) * 392, 415 + Math.sin(th) * 204]);
      }
      g.poly(ellPts, {fill: P.blue, fillAlpha: 0.06, line: P.blue, st: 1.4, a: aP * 0.72, main: false});

      // 112 Luminous Voter Orbs
      const uSamp = ease(tSample);
      for (const v of S19_VOTERS) {
        const stagger = ease(clamp(aP * 1.45 - v.order * 0.38));
        if (stagger <= 0.01) continue;
        const baseCol = v.yes ? P.cyan : P.axis;
        const baseR = v.yes ? 5.2 : 4.0;
        const baseA = v.yes ? stagger * 0.84 : stagger * 0.56;
        g.dot(v.x, v.y, baseR, baseCol, baseA, false, v.yes ? 6 : 0);

        // Random sample rings highlighting n independently polled citizens (SEG 03)
        if (v.sampled && uSamp > 0.01) {
          const sp = ease(clamp(uSamp * 1.4 - v.order * 0.3));
          if (sp > 0.01) {
            drawRing(g, v.x, v.y, 12.5, P.gold, {st: 2.2, a: sp * 0.92, glow: 8});
            drawGlowDot(g, v.x, v.y, 5.8, v.yes ? P.cyan : P.gloss, {a: sp, glow: 10});
          }
        }
      }

      if (tSample > 0.008) {
        safeText(g, 'Independent Random Sample', 520, 648, 22, 'gloss', {
          color: P.gold,
          a: ease(tSample),
          weight: 700,
        });
      }
    }

    // ---- RIGHT STAGE (rx = 1435): Bernoulli Model, Estimator M_n & Boss Contract ----
    const rx = 1435;

    if (tBern > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X_i} \\sim \\mathrm{Bernoulli}(\\textcolor{${P.cyan}}{f}) \\qquad (i = 1, \\dots, \\textcolor{${P.gold}}{n})`,
        rx,
        166,
        30,
        'formula',
        {color: P.white, a: clamp(tBern * 1.4), write: tBern, glow: 10},
      );
    }

    if (tYes > 0.008) {
      drawGlowDot(g, 1148, 240, 6.2, P.cyan, {a: ease(tYes), glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{X_i = 1}\\;\\text{ (prob } \\textcolor{${P.cyan}}{f}\\text{)}`, 1170, 240, 24, 'formula', {
        color: P.white,
        align: 'left',
        a: ease(tYes),
      });
    }
    if (tNo > 0.008) {
      drawGlowDot(g, 1468, 240, 5.5, P.gloss, {a: ease(tNo), glow: 6});
      g.tex(`\\textcolor{${P.gloss}}{X_i = 0}\\;\\text{ (prob } 1 - \\textcolor{${P.cyan}}{f}\\text{)}`, 1490, 240, 24, 'formula', {
        color: P.gloss,
        align: 'left',
        a: ease(tNo),
      });
    }

    if (tMn > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{M_n} = \\frac{\\textcolor{${P.cyan}}{S_n}}{\\textcolor{${P.gold}}{n}} = \\frac{X_1 + \\cdots + X_n}{n}`,
        rx,
        336,
        34,
        'formula',
        {color: P.white, a: clamp(tMn * 1.4), write: tMn, glow: 10},
      );
    }

    if (tBoss > 0.008) {
      const aBo = ease(tBoss);
      g.line([1045, 404, 1825, 404], P.axis, 1.3, aBo * 0.56);
      safeText(g, 'Two-Parameter Polling Contract', rx, 444, 24, 'anchor', {
        color: P.gold,
        a: aBo,
        weight: 700,
      });
    }

    if (tSpec > 0.008) {
      const aSp = ease(tSpec);
      // Clean geometric accuracy bracket [f - 0.01, f + 0.01]
      const yGauge = 516;
      const xC = rx;
      g.line([xC - 260, yGauge, xC + 260, yGauge], P.gloss, 2.0, aSp * 0.72);
      g.line([xC - 135, yGauge, xC + 135, yGauge], P.green, 5.0, aSp * 0.9, false, true, false, 12);
      drawGlowDot(g, xC, yGauge, 6.2, P.cyan, {a: aSp, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{f}`, xC, yGauge - 28, 23, 'formula', {a: aSp});
      g.tex(`\\textcolor{${P.green}}{\\pm 1\\%\\text{ accuracy}}`, xC - 170, yGauge + 34, 22, 'formula', {a: aSp});
      g.tex(`\\textcolor{${P.gold}}{95\\%\\text{ confidence}}`, xC + 170, yGauge + 34, 22, 'formula', {a: aSp});
    }

    if (tContract > 0.008) {
      g.tex(
        `P\\!\\left(|\\textcolor{${P.cyan}}{M_n} - \\textcolor{${P.cyan}}{f}| \\ge \\textcolor{${P.gold}}{0.01}\\right) \\le \\textcolor{${P.coral}}{0.05}`,
        rx,
        626,
        36,
        'formula',
        {color: P.white, a: clamp(tContract * 1.4), write: tContract, glow: 14},
      );
    }

    // ---- BOTTOM ARENA (y = 708..860): Chebyshev's Looming Coral Ghost Bar n = 50,000 ----
    if (tCheby > 0.008) {
      const aCh = ease(tCheby);
      g.line([110, 704, 1810, 704], P.axis, 1.3, aCh * 0.55);

      const xBar0 = 260;
      const xBarMax = 1720;
      const xBarCur = mix(xBar0 + 16, xBarMax, aCh);
      const yBar = 788;

      // Looming coral ghost bar (pure g.poly via drawHBar — ZERO g.rect()!)
      drawHBar(g, xBar0, xBarCur, yBar, 46, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.28,
        a: aCh,
        glow: 12,
      });

      safeText(g, 'Chebyshev', 174, yBar, 24, 'anchor', {
        color: P.coral,
        a: aCh,
        weight: 700,
      });

      g.tex(`\\textcolor{${P.coral}}{n = 50{,}000}\\;\\text{ interviews}`, 990, yBar, 28, 'formula', {
        color: P.white,
        a: aCh,
        glow: 10,
      });

      // Radiant emerald CLT slash beacon slicing the 50,000 bar (SEG 10)
      if (tSlash > 0.008) {
        const uSl = ease(tSlash);
        const xSlice = mix(xBarMax, xBar0 + (xBarMax - xBar0) * 0.21, uSl);
        g.line([xSlice, yBar - 36, xSlice, yBar + 38], P.green, 4.2, uSl, false, true, false, 16);
        drawGlowDot(g, xSlice, yBar, 7.2, P.green, {a: uSl, glow: 16});
        safeText(g, 'CLT Target', xSlice, 722, 23, 'anchor', {
          color: P.green,
          a: uSl,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s20: Massaging the Polling Error Event into Z_n — cinema3d STAGE #2!
  // frames=4291, speechFrames=4252, maxAnimFinish<=4225, 3D orbit settles at f=3517!
  // --------------------------------------------------------------------------
  s20_massaging_event_to_zn: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all finish <= 4100 << 4231!)
    const tStage3D = onAt(b, 410, 96); // SEG 02: "Massage both sides ... Z_n emerges"
    const tStep1 = onAt(b, 946, 90); // SEG 03: "|M_n - f| >= 0.01"
    const tStep2 = onAt(b, 1480, 96); // SEG 04: "|(S_n - nf) / n| >= 0.01"
    const tRecipe = onAt(b, 1891, 84); // SEG 05-06: "exact recipe for Z_n ... denominator n vs sigma sqrt(n)"
    const tStep3A = onAt(b, 2492, 96); // SEG 07: "Divide by sigma, split n into sqrt(n) * sqrt(n)"
    const tStep3B = onAt(b, 2939, 84); // SEG 08: "Move one factor of sqrt(n) across to RHS"
    const tStep4 = onAt(b, 3346, 96); // SEG 09: "|Z_n| >= 0.01 sqrt(n) / sigma"
    const tCltFinal = onAt(b, 3972, 108); // SEG 10: "P(|Z| >= 0.01 sqrt(n) / sigma)" (finishes 4080 << 4231!)

    // Silky bounded 3D camera orbit settles 100% at f = 1217 + 2300 = 3517 (774f static tail -> 60f shimmer = 0!)
    const tOrbit = onAt(b, 1217, 2300);

    // Funnel growth stages driven strictly by algebraic steps:
    //   Stage 1 (tStep1): back slice v = 0 (raw M_n)
    //   Stage 2 (tStep2): funnel extends v: 0 -> 0.50 (centered S_n - nf)
    //   Stage 3 (tStep3B): funnel completes v: 0.50 -> 1.00 (unit bell Z_n)
    const vMax = mix(0.05, 0.5, ease(tStep2)) + mix(0, 0.5, ease(tStep3B));

    // ---- Top Minimalist Header ----
    safeText(g, 'Massaging the Polling Event into Standardized Form', 960, 52, 34, 'anchor', {
      color: P.purple,
      a: intro,
      weight: 700,
    });

    // ---- LEFT/CENTER HERO: cinema3d STAGE #2 — 3D Standardization Funnel (M_n -> Z_n) ----
    if (tStage3D > 0.008) {
      const a3 = ease(tStage3D);
      const yaw = mix(-0.76, -0.46, ease(tOrbit));
      const pitch = mix(0.45, 0.35, ease(tOrbit));
      const depthScale = 2.2; // Rich 3D funnel depth separation from back M_n (y=0) to front Z_n (y=2.2)
      const cam = makeCam3D({
        yaw,
        pitch,
        dist: 9.5,
        cx: 600,
        cy: 496,
        scale: 1080,
        target: [0.15, 1.1, 0.62],
        lightDir: [0.44, -0.58, 0.72],
      });

      // Floor grid over standardized/raw coordinate x in [-3.4, 3.4], funnel stage y in [0, 2.2]
      drawGrid3D(g, cam, {
        xRange: [-3.4, 3.4],
        yRange: [0.0, depthScale],
        z: 0,
        stepX: 0.85,
        stepY: 0.55,
        color: P.blue,
        borderColor: P.purple,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.66,
        st: 1.1,
      });

      // 3D Coordinate Axes anchored at (0, 0, 0)
      drawAxes3D(g, cam, {
        xRange: [-3.5, 3.6],
        yRange: [0.0, depthScale + 0.16],
        zRange: [0, 2.2],
        origin: [0, 0, 0],
        ticks: 4,
        color: P.gloss,
        a: a3 * 0.82,
        st: 2.0,
      });

      // Subtle axis labels projected cleanly in 3D space
      const pXEnd = cam.project([3.85, 0, 0]);
      const pZTop = cam.project([0, 0, 2.42]);
      if (pXEnd.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, pXEnd.x, pXEnd.y + 8, 25, 'formula', {a: a3});
      if (pZTop.visible) g.tex(`\\textcolor{${P.purple}}{p}`, pZTop.x - 16, pZTop.y - 6, 25, 'formula', {a: a3});

      // Back Cyan Distribution Slice (v = 0: Raw M_n centered at f)
      if (tStep1 > 0.008) {
        const u1 = ease(tStep1);
        const backPts: Vec3[] = [];
        for (let i = 0; i <= 56; i++) {
          const xv = mix(-3.3, 3.3, i / 56);
          backPts.push([xv, 0.0, s20FunnelZ(xv, 0.0) * u1]);
        }
        drawCurve3D(g, cam, backPts, P.cyan, {st: 3.8, a: u1, glow: 12, main: true});

        const pBackPeak = cam.project([s20Center(0), 0.0, s20FunnelZ(s20Center(0), 0.0) * u1 + 0.28]);
        if (pBackPeak.visible) {
          g.tex(`\\textcolor{${P.cyan}}{M_n}`, pBackPeak.x, pBackPeak.y - 12, 28, 'formula', {
            a: u1,
            glow: 10,
          });
        }
      }

      // Unified Painter-Sorted 3D Violet Standardization Funnel Surface (v: 0 -> vMax)!
      if (tStep2 > 0.008 && vMax > 0.08) {
        const aFunnel = ease(tStep2);
        const surfaces: Surface3DSpec[] = [
          {
            fn: (x, v): Vec3 => [x, v * depthScale, s20FunnelZ(x, v) * aFunnel],
            uRange: [-3.3, 3.3],
            vRange: [0.0, Math.min(1.0, vMax)],
            opts: {
              nu: 28,
              nv: 16,
              color: P.purple,
              color2: P.cyan,
              wireColor: P.purple,
              wireSt: 0.65,
              a: 0.44 * aFunnel,
              shadeStrength: 0.46,
              zClip: [0, 2.25],
              yMaxScreen: 845,
            },
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Glowing golden boundary rail curves gliding along the funnel walls (+/- cutoff)!
        const railL: Vec3[] = [];
        const railR: Vec3[] = [];
        const railSteps = 28;
        for (let j = 0; j <= railSteps; j++) {
          const vv = mix(0, Math.min(1, vMax), j / railSteps);
          const xl = s20CutoffX(vv, -1);
          const xr = s20CutoffX(vv, 1);
          railL.push([xl, vv * depthScale, s20FunnelZ(xl, vv) * aFunnel + 0.03]);
          railR.push([xr, vv * depthScale, s20FunnelZ(xr, vv) * aFunnel + 0.03]);
        }
        drawCurve3D(g, cam, railL, P.gold, {st: 3.4, a: aFunnel * 0.94, glow: 12, main: true});
        drawCurve3D(g, cam, railR, P.gold, {st: 3.4, a: aFunnel * 0.94, glow: 12, main: true});
      }

      // Mid-Stage Centered Crest (v = 0.50: S_n - nf)
      if (tStep2 > 0.008) {
        const u2 = ease(tStep2);
        const midPts: Vec3[] = [];
        for (let i = 0; i <= 56; i++) {
          const xv = mix(-3.3, 3.3, i / 56);
          midPts.push([xv, 0.5 * depthScale, s20FunnelZ(xv, 0.5) * u2]);
        }
        drawCurve3D(g, cam, midPts, P.purple, {st: 2.8, a: u2 * 0.85, glow: 8, main: false});
      }

      // Front Emerald Unit Bell Z_n -> Z (v = 1.00, SEG 08..10)
      if (tStep3B > 0.008) {
        const uF = ease(tStep3B);
        const frontPts: Vec3[] = [];
        const leftTail: Vec3[] = [];
        const rightTail: Vec3[] = [];
        for (let i = 0; i <= 68; i++) {
          const xv = mix(-3.3, 3.3, i / 68);
          const zv = s20FunnelZ(xv, 1.0) * uF;
          frontPts.push([xv, depthScale, zv]);
          if (xv <= -S20_ZC) leftTail.push([xv, depthScale, zv]);
          if (xv >= S20_ZC) rightTail.push([xv, depthScale, zv]);
        }
        drawCurve3D(g, cam, frontPts, P.green, {st: 4.4, a: uF, glow: 14, main: true});

        // Glowing coral outer error tails beyond +/- 0.01*sqrt(n)/sigma (SEG 09-10)
        if (tStep4 > 0.008) {
          const aT = ease(tStep4);
          drawCurve3D(g, cam, leftTail, P.coral, {st: 5.2, a: aT, glow: 16, main: true});
          drawCurve3D(g, cam, rightTail, P.coral, {st: 5.2, a: aT, glow: 16, main: true});

          // Vertical golden cutoff needles on the front emerald bell
          for (const sgn of [-1, 1] as const) {
            const xc = sgn * S20_ZC;
            const pBase = cam.project([xc, depthScale, 0]);
            const pTop = cam.project([xc, depthScale, s20FunnelZ(xc, 1.0) * uF]);
            if (pBase.visible && pTop.visible) {
              g.line([pBase.x, pBase.y, pTop.x, pTop.y], P.gold, 3.2, aT, false, true, false, 12);
              drawGlowDot(g, pBase.x, pBase.y, 6.2, P.gold, {a: aT, glow: 14});
            }
          }

          // Vertical coral tail ribs inside outer wings for crystalline visual mass
          for (const xr of [-3.0, -2.6, -2.2, 2.2, 2.6, 3.0]) {
            const p0 = cam.project([xr, depthScale, 0]);
            const p1 = cam.project([xr, depthScale, s20FunnelZ(xr, 1.0) * uF]);
            if (p0.visible && p1.visible) {
              g.line([p0.x, p0.y, p1.x, p1.y], P.coral, 2.4, aT * 0.78, false, false, false, 8);
            }
          }
        }

        // Front crest label positioned cleanly left of the vertical p-axis (zero stroke overlap!)
        const pFrontPeak = cam.project([0, depthScale, s20FunnelZ(0, 1.0) * uF + 0.25]);
        if (pFrontPeak.visible) {
          const [znOut, zCltIn] = phaseSwap(tCltFinal);
          if (znOut > 0.008) {
            g.tex(`\\textcolor{${P.green}}{Z_n}`, pFrontPeak.x - 42, pFrontPeak.y - 10, 30, 'formula', {
              a: uF * znOut,
              glow: 12,
            });
          }
          if (zCltIn > 0.008) {
            g.tex(`\\textcolor{${P.green}}{Z \\sim \\mathcal{N}(0, 1)}`, pFrontPeak.x - 92, pFrontPeak.y - 16, 28, 'formula', {
              a: zCltIn,
              glow: 14,
            });
          }
        }
      }

      // Clean legend caption beneath 3D stage (y = 834 << 885!)
      safeText(g, '3D Standardization Funnel', 585, 832, 23, 'gloss', {
        color: P.purple,
        a: a3 * 0.9,
        weight: 700,
      });
    }

    // ---- RIGHT ALGEBRAIC TRANSFORMATION LADDER (rx = 1515, ZERO boxes, ZERO overlaps!) ----
    const rx = 1515;
    g.line([1166, 126, 1166, 834], P.axis, 1.3, intro * 0.45, false, false, true);

    // Step 1 (y = 186): Start from |M_n - f| >= 0.01
    if (tStep1 > 0.008) {
      safeText(g, 'Target Error Event', rx, 134, 21, 'gloss', {
        color: P.cyan,
        a: ease(tStep1) * 0.9,
        weight: 700,
      });
      g.tex(
        `|\\textcolor{${P.cyan}}{M_n} - \\textcolor{${P.cyan}}{f}| \\ge \\textcolor{${P.gold}}{0.01}`,
        rx,
        186,
        34,
        'formula',
        {color: P.white, a: clamp(tStep1 * 1.4), write: tStep1, glow: 10},
      );
    }

    // Step 2 (y = 310): Substitute M_n = S_n / n -> |(S_n - nf) / n| >= 0.01
    if (tStep2 > 0.008) {
      const a2 = ease(tStep2);
      g.line([rx, 224, rx, 260], P.purple, 2.2, a2 * 0.85, true, false, false, 6);
      g.tex(
        `\\left|\\frac{\\textcolor{${P.cyan}}{S_n} - n\\textcolor{${P.cyan}}{f}}{n}\\right| \\ge \\textcolor{${P.gold}}{0.01}`,
        rx,
        318,
        34,
        'formula',
        {color: P.white, a: clamp(tStep2 * 1.4), write: tStep2, glow: 10},
      );
    }

    // Step 3 Slot (y = 468): Clean 3-way phaseSwap:
    //   (a) Z_n recipe comparison (SEG 05-06)
    //   (b) Divide by sigma & split n = sqrt(n)*sqrt(n) (SEG 07)
    //   (c) Shift sqrt(n) rightward: |(S_n - nf)/(sigma sqrt(n))| >= 0.01 sqrt(n) / sigma (SEG 08)
    const [recOut, divIn] = phaseSwap(tStep3A);
    const [divOut, shiftIn] = phaseSwap(tStep3B);

    if (tRecipe > 0.008 && recOut > 0.008) {
      safeText(g, 'Need Standardized Denominator', rx, 404, 21, 'gloss', {
        color: P.gold,
        a: ease(tRecipe) * recOut * 0.92,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{Z_n} = \\frac{S_n - nf}{\\textcolor{${P.gold}}{\\sigma\\sqrt{n}}}`,
        rx,
        468,
        34,
        'formula',
        {color: P.white, a: clamp(tRecipe * 1.4) * recOut, write: tRecipe, glow: 10},
      );
    }

    if (divIn > 0.008 && divOut > 0.008) {
      g.line([rx, 378, rx, 412], P.purple, 2.2, divIn * divOut * 0.85, true, false, false, 6);
      g.tex(
        `\\left|\\frac{S_n - nf}{\\textcolor{${P.gold}}{\\sigma\\sqrt{n}}\\cdot\\textcolor{${P.purple}}{\\sqrt{n}}}\\right| \\ge \\frac{0.01}{\\textcolor{${P.gold}}{\\sigma}}`,
        rx,
        468,
        32,
        'formula',
        {color: P.white, a: divIn * divOut, glow: 10},
      );
    }

    if (shiftIn > 0.008) {
      g.line([rx, 378, rx, 412], P.purple, 2.2, shiftIn * 0.85, true, false, false, 6);
      g.tex(
        `\\left|\\frac{\\textcolor{${P.green}}{S_n - nf}}{\\textcolor{${P.green}}{\\sigma\\sqrt{n}}}\\right| \\ge \\frac{\\textcolor{${P.gold}}{0.01\\sqrt{n}}}{\\textcolor{${P.coral}}{\\sigma}}`,
        rx,
        468,
        34,
        'formula',
        {color: P.white, a: shiftIn, glow: 12},
      );
    }

    // Step 4 (y = 612): Recognize exact |Z_n| >= 0.01 sqrt(n) / sigma (SEG 09)
    if (tStep4 > 0.008) {
      const a4 = ease(tStep4);
      g.line([rx, 526, rx, 560], P.green, 2.4, a4 * 0.88, true, false, false, 8);
      g.tex(
        `|\\textcolor{${P.green}}{Z_n}| \\ge \\frac{\\textcolor{${P.gold}}{0.01\\sqrt{n}}}{\\textcolor{${P.coral}}{\\sigma}}`,
        rx,
        612,
        36,
        'formula',
        {color: P.white, a: clamp(tStep4 * 1.4), write: tStep4, glow: 12},
      );
    }

    // Step 5 (y = 758): Apply CLT (Z_n -> Z) -> P(|Z| >= 0.01 sqrt(n) / sigma) (SEG 10)
    if (tCltFinal > 0.008) {
      const a5 = ease(tCltFinal);
      g.line([rx, 658, rx, 692], P.green, 2.6, a5, true, false, false, 10);
      safeText(g, 'CLT', rx + 42, 675, 20, 'anchor', {
        color: P.green,
        a: a5,
        weight: 700,
      });
      g.tex(
        `P\\!\\left(|\\textcolor{${P.green}}{Z}| \\ge \\frac{\\textcolor{${P.gold}}{0.01\\sqrt{n}}}{\\textcolor{${P.coral}}{\\sigma}}\\right)`,
        rx,
        758,
        38,
        'formula',
        {color: P.white, a: clamp(tCltFinal * 1.4), write: tCltFinal, glow: 16},
      );
      g.line([1280, 816, mix(1280, 1750, a5), 816], P.green, 2.2, a5 * 0.82, false, false, false, 10);
    }
  },

  // --------------------------------------------------------------------------
  // s21: The Unknown Sigma Catch & Universal Worst-Case Ceiling (sigma <= 1/2)
  // frames=4303, speechFrames=4264, maxAnimFinish<=4240
  // --------------------------------------------------------------------------
  s21_unknown_sigma_obstacle: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all finish <= 4150 << 4243!)
    const tSnagHdr = onAt(b, 301, 66); // SEG 01: "circular[301] snag[350]"
    const tThresh = onAt(b, 523, 84); // SEG 02: "right hand threshold 0.01 sqrt(n) / sigma"
    const tSpotSigma = onAt(b, 817, 160); // SEG 02: "divided by sigma[817]" -> damped 1-cycle coral ring spotlight
    const tVarBern = onAt(b, 1247, 84); // SEG 04: "variance[1247] equals f(1-f)"
    const tSigBern = onAt(b, 1518, 96); // SEG 04: "sigma[1518] equals sqrt(f(1-f))"
    const tCircular = onAt(b, 1922, 90); // SEG 05: "requires knowing f ... unknown fraction"
    const tAxes = onAt(b, 2484, 84); // SEG 06: "universal[2492] worst case bound"
    const tParab = onAt(b, 2747, 108); // SEG 07: "symmetric parabola[2772] f(1-f)"
    const tPeakF = onAt(b, 2972, 72); // SEG 07: "f[2972] equals one half"
    const tPeakVar = onAt(b, 3163, 90); // SEG 08: "variance[3163] equals 1/4"
    const tArch = onAt(b, 3425, 114); // SEG 09: "square[3425] roots -> sigma(f) arch"
    const tCeiling = onAt(b, 3670, 96); // SEG 09: "sigma[3670] is at most one half" (ONLY after spoken!)
    const tDirCheck = onAt(b, 4030, 96); // SEG 10: "replacing sigma by 1/2 requires verifying direction" (finishes 4126!)

    // ---- Top Minimalist Header ----
    const [hdr1Out, hdr2In] = phaseSwap(tSnagHdr);
    if (intro > 0.008 && hdr1Out > 0.008) {
      safeText(g, 'Approaching the Standard Normal Table', 960, 52, 34, 'anchor', {
        color: P.green,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'The Unknown Sigma Obstacle', 960, 52, 34, 'anchor', {
        color: P.coral,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- TOP HERO FORMULA SLOT (y = 160): Spotlighted Threshold 0.01*sqrt(n)/sigma ----
    if (tThresh > 0.008) {
      g.tex(
        `P\\!\\left(|\\textcolor{${P.green}}{Z}| \\ge \\frac{\\textcolor{${P.gold}}{0.01\\sqrt{n}}}{\\textcolor{${P.coral}}{\\sigma}}\\right)`,
        960,
        158,
        40,
        'formula',
        {color: P.white, a: clamp(tThresh * 1.4), write: tThresh, glow: 12},
      );

      // Damped glowing coral spotlight ring around denominator sigma (finishes cleanly at f=977 -> 0 shimmer!)
      if (tSpotSigma > 0.008) {
        const uS = ease(tSpotSigma);
        // Smooth 1-cycle damped bloom pulse (sin(pi * uS) returns cleanly to 0 at uS = 1!)
        const pulse = Math.sin(uS * Math.PI);
        const rInner = mix(32, 23, uS) + pulse * 5;
        const rOuter = 31 + pulse * 14;
        const sigCx = 1027;
        const sigCy = 188;
        drawRing(g, sigCx, sigCy, rInner, P.coral, {st: 3.0, a: clamp(tSpotSigma * 1.8), glow: 14});
        if (pulse > 0.01) {
          drawRing(g, sigCx, sigCy, rOuter, P.coral, {st: 1.6, a: pulse * 0.72, glow: 12});
        }
      }
    }

    // ---- UPPER CONTEXT ROW (y = 286): Bernoulli Variance & Standard Deviation + Circular Snag ----
    if (tVarBern > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.cyan}}{X_i}) = \\textcolor{${P.purple}}{f(1 - f)}`,
        460,
        286,
        32,
        'formula',
        {color: P.white, a: clamp(tVarBern * 1.4), write: tVarBern, glow: 10},
      );
    }
    if (tSigBern > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\sigma} = \\sqrt{\\textcolor{${P.cyan}}{f(1 - f)}}`,
        1460,
        286,
        34,
        'formula',
        {color: P.white, a: clamp(tSigBern * 1.4), write: tSigBern, glow: 12},
      );
    }

    // Circular Catch Emblem nestled cleanly in the center gap between the two formulas (fades out when arch starts!)
    const circOut = offAt(b, 2400, 64);
    if (tCircular > 0.008 && circOut > 0.008) {
      const aCr = ease(tCircular) * circOut;
      drawCalloutArc(g, [835, 270], [1085, 270], {
        bend: -0.22,
        color: P.coral,
        st: 2.2,
        a: aCr,
        t: tCircular,
        glow: 8,
      });
      drawCalloutArc(g, [1085, 304], [835, 304], {
        bend: -0.22,
        color: P.coral,
        st: 2.2,
        a: aCr,
        t: tCircular,
        glow: 8,
      });
      safeText(g, 'Circular Catch', 960, 286, 22, 'anchor', {
        color: P.coral,
        a: aCr,
        weight: 700,
      });
    }

    // ---- LOWER MAIN STAGE (x = 220..1180, y = 408..786): Parabola f(1-f) & Semicircle Arch sqrt(f(1-f)) ----
    if (tAxes > 0.008) {
      const aAx = ease(tAxes);
      const ax = createAxes2D({
        x0: 240,
        x1: 1150,
        y0: 786,
        y1: 404,
        xRange: [0, 1],
        yRange: [0, 0.58],
      });

      drawCleanAxes(g, ax, {
        a: aAx,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0.25, 0.5],
        xFmt: v => (v === 0 ? '0' : v === 1 ? '1' : v === 0.5 ? '0.5' : v.toFixed(2)),
        yFmt: v => v.toFixed(2),
        tickSize: 21,
        tickOffset: 28,
        xTipExtra: 28,
        yTipExtra: 22,
      });
      g.tex(`\\textcolor{${P.cyan}}{f}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: aAx});

      // Symmetric Variance Parabola f(1 - f) peaking at (0.5, 0.25) (SEG 07)
      if (tParab > 0.008) {
        const aPa = ease(tParab);
        const parabFn = (f: number) => Math.max(0, f * (1 - f));
        drawShadedUnder(g, ax, parabFn, 0, 1, P.purple, {
          fillAlpha: mix(0.2, 0.1, ease(tArch)),
          a: aPa,
          steps: 72,
        });
        drawCurve2D(g, ax, parabFn, {
          xMin: 0,
          xMax: 1,
          color: P.purple,
          st: 3.4,
          a: aPa * mix(1.0, 0.72, ease(tArch)),
          t: tParab,
          glow: 10,
          steps: 96,
        });
        g.tex(`\\textcolor{${P.purple}}{f(1 - f)}`, ax.px(0.84), ax.py(0.14) - 42, 25, 'formula', {
          a: aPa,
          glow: 6,
        });
      }

      // Vertical dashed symmetry axis at f = 1/2 (arrow: false!)
      if (tPeakF > 0.008) {
        const aPf = ease(tPeakF);
        const xHalf = ax.px(0.5);
        g.line([xHalf, ax.y0, xHalf, ax.py(0.54)], P.gold, 2.2, aPf * 0.78, false, false, true, 8);
      }

      // Variance Peak Beacon at (1/2, 1/4) (SEG 08)
      if (tPeakVar > 0.008) {
        const aPv = ease(tPeakVar);
        const pxV = ax.px(0.5);
        const pyV = ax.py(0.25);
        g.line([ax.x0, pyV, pxV, pyV], P.purple, 1.8, aPv * 0.65, false, false, true);
        drawGlowDot(g, pxV, pyV, 6.8, P.purple, {a: aPv, glow: 12});
        g.tex(`\\textcolor{${P.purple}}{(1/2,\\; 1/4)}`, pxV + 92, pyV - 20, 23, 'formula', {
          a: aPv,
          glow: 8,
        });
      }

      // Semicircle-like Standard Deviation Arch sigma(f) = sqrt(f(1-f)) (SEG 09)
      if (tArch > 0.008) {
        const aAr = ease(tArch);
        const archFn = (f: number) => Math.sqrt(Math.max(0, f * (1 - f)));
        drawShadedUnder(g, ax, archFn, 0, 1, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.16,
          a: aAr,
          steps: 96,
        });
        drawCurve2D(g, ax, archFn, {
          xMin: 0,
          xMax: 1,
          color: P.cyan,
          st: 4.4,
          a: aAr,
          t: tArch,
          glow: 14,
          steps: 120,
        });
        g.tex(`\\textcolor{${P.cyan}}{\\sigma(f) = \\sqrt{f(1 - f)}}`, ax.px(0.22), 416, 25, 'formula', {
          a: aAr,
          glow: 10,
        });
      }

      // Universal Worst-Case Ceiling Beam at sigma = 1/2 (ONLY AFTER SPOKEN at f=3670!)
      if (tCeiling > 0.008) {
        const aCe = ease(tCeiling);
        const pyHalf = ax.py(0.5);
        const xEndCe = mix(ax.x0, ax.x1, aCe);
        g.line([ax.x0, pyHalf, xEndCe, pyHalf], P.gold, 3.2, aCe * 0.94, false, true, true, 12);
        drawRing(g, ax.px(0.5), pyHalf, 15, P.gold, {st: 2.8, a: aCe, glow: 12});
        drawGlowDot(g, ax.px(0.5), pyHalf, 7.6, P.gold, {a: aCe, glow: 16});
        g.tex(`\\textcolor{${P.gold}}{(1/2,\\; 1/2)}`, ax.px(0.5) + 98, pyHalf - 28, 25, 'formula', {
          a: aCe,
          glow: 12,
        });
      }
    }

    // ---- LOWER-RIGHT BOUND LEDGER (rx = 1555, ZERO boxes!) ----
    const rx = 1555;

    if (tPeakVar > 0.008) {
      g.line([1275, 426, 1835, 426], P.axis, 1.3, ease(tPeakVar) * 0.55);
      safeText(g, 'Worst-Case Variance Peak', rx, 466, 22, 'gloss', {
        color: P.purple,
        a: ease(tPeakVar),
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.purple}}{f(1 - f)} \\le \\frac{1}{2}\\cdot\\frac{1}{2} = \\textcolor{${P.purple}}{\\frac{1}{4}}`,
        rx,
        532,
        31,
        'formula',
        {color: P.white, a: clamp(tPeakVar * 1.4), write: tPeakVar, glow: 10},
      );
    }

    if (tCeiling > 0.008) {
      const aCe = ease(tCeiling);
      g.line([1275, 594, 1835, 594], P.gold, 1.6, aCe * 0.65);
      safeText(g, 'Universal Ceiling', rx, 632, 24, 'anchor', {
        color: P.gold,
        a: aCe,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma \\le \\frac{1}{2}} \\qquad (\\forall\\, f \\in [0, 1])`,
        rx,
        702,
        36,
        'formula',
        {color: P.white, a: clamp(tCeiling * 1.4), write: tCeiling, glow: 16},
      );
    }

    if (tDirCheck > 0.008) {
      const aDc = ease(tDirCheck);
      safeText(g, 'Crucial Check: Direction of Inequality', rx, 788, 22, 'anchor', {
        color: P.coral,
        a: aDc,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s22: Checking the Inequality Direction Geometrically on the Z-Axis
  // frames=3337, speechFrames=3298, maxAnimFinish<=3275
  // --------------------------------------------------------------------------
  s22_conservative_bound_direction: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act3_sheet.txt (all finish <= 3160 << 3277!)
    const tBell = onAt(b, 248, 96); // SEG 01: "geometrically[248] on the z axis"
    const tA1 = onAt(b, 415, 72); // SEG 02: "sigma[415] <= 1/2"
    const tInvert = onAt(b, 689, 72); // SEG 03: "reverses[689] its direction cleanly"
    const tA2 = onAt(b, 852, 84); // SEG 04: "1/sigma[852] >= 2"
    const tMult = onAt(b, 1170, 96); // SEG 05: "Multiply by 0.01 sqrt(n)" -> 0.02 sqrt(n) <= 0.01 sqrt(n) / sigma
    const tMarkLeft = onAt(b, 1429, 84); // SEG 06: "known cutoff 0.02 sqrt(n)[1429] sits to the left"
    const tMarkRight = onAt(b, 1667, 84); // SEG 06: "true cutoff 0.01 sqrt(n)/sigma[1667]"
    const tInnerTail = onAt(b, 2096, 96); // SEG 08: "beyond the farther right cutoff"
    const tOuterTail = onAt(b, 2532, 114); // SEG 09: "outer interval from 0.02 sqrt(n) upward swallows true tail"
    const tFinalBound = onAt(b, 2994, 114); // SEG 10: "true error probability <= P(|Z| >= 0.02 sqrt(n))" (finishes 3108!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Checking Inequality Direction on the Z-Axis', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP ALGEBRAIC INVERSION CHAIN (y = 152, crisp horizontal progression!) ----
    if (tA1 > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\sigma} \\le \\frac{1}{2}`, 296, 152, 34, 'formula', {
        color: P.white,
        a: clamp(tA1 * 1.4),
        write: tA1,
        glow: 10,
      });
    }

    if (tInvert > 0.008) {
      const aInv = ease(tInvert);
      g.line([416, 152, mix(416, 560, aInv), 152], P.gold, 2.6, aInv, true, false, false, 8);
      safeText(g, 'Reciprocal Flips', 488, 120, 20, 'gloss', {
        color: P.gold,
        a: aInv,
        weight: 700,
      });
    }

    if (tA2 > 0.008) {
      g.tex(`\\frac{1}{\\textcolor{${P.cyan}}{\\sigma}} \\ge \\textcolor{${P.gold}}{2}`, 686, 152, 35, 'formula', {
        color: P.white,
        a: clamp(tA2 * 1.4),
        write: tA2,
        glow: 12,
      });
    }

    if (tMult > 0.008) {
      const aMu = ease(tMult);
      g.line([806, 152, mix(806, 1020, aMu), 152], P.gold, 2.6, aMu, true, false, false, 8);
      g.tex(`\\times\\, \\textcolor{${P.gold}}{0.01\\sqrt{n}}`, 912, 118, 22, 'formula', {a: aMu});
      g.tex(
        `\\textcolor{${P.gold}}{0.02\\sqrt{n}} \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{0.01\\sqrt{n}}}{\\textcolor{${P.cyan}}{\\sigma}}`,
        1346,
        152,
        36,
        'formula',
        {color: P.white, a: clamp(tMult * 1.4), write: tMult, glow: 14},
      );
    }

    // ---- HERO CONTAINMENT INEQUALITY (y = 266, SEG 10) ----
    if (tFinalBound > 0.008) {
      const aFb = ease(tFinalBound);
      g.tex(
        `P\\!\\left(|\\textcolor{${P.green}}{Z}| \\ge \\frac{\\textcolor{${P.cyan}}{0.01\\sqrt{n}}}{\\textcolor{${P.cyan}}{\\sigma}}\\right) \\;\\le\\; P\\!\\left(|\\textcolor{${P.green}}{Z}| \\ge \\textcolor{${P.coral}}{0.02\\sqrt{n}}\\right)`,
        960,
        266,
        36,
        'formula',
        {color: P.white, a: clamp(tFinalBound * 1.4), write: tFinalBound, glow: 14},
      );
      g.line([485, 316, mix(485, 1435, aFb), 316], P.green, 2.2, aFb * 0.8, false, false, false, 10);
    }

    // ---- LOWER HERO STAGE (x = 200..1720, y = 378..748): Right-Half Standard Normal Bell N(0, 1) ----
    if (tBell > 0.008) {
      const aB = ease(tBell);
      const ax = createAxes2D({
        x0: 210,
        x1: 1700,
        y0: 748,
        y1: 376,
        xRange: [-0.6, 3.6],
        yRange: [0, 0.44],
      });

      const bellFn = (z: number) => normalPdf(z, 0, 1);
      const zKnown = 1.48; // 0.02*sqrt(n) on the LEFT
      const zTrue = 2.16; // 0.01*sqrt(n)/sigma further RIGHT

      drawCleanAxes(g, ax, {
        a: aB,
        xTicks: [0, 1, 2, 3],
        yTicks: [],
        showY: false,
        tickSize: 21,
        tickOffset: 28,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{z}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: aB});

      // Center zero symmetry line (dashed, arrow: false!)
      g.line([ax.px(0), ax.y0, ax.px(0), ax.py(bellFn(0)) - 12], P.gloss, 1.8, aB * 0.65, false, false, true);
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, ax.px(0.55), ax.py(0.39), 28, 'formula', {
        a: aB,
        glow: 10,
      });

      // Soft emerald bell body base
      drawShadedUnder(g, ax, bellFn, -0.58, 3.55, P.green, {fillAlpha: 0.14, a: aB, steps: 92});

      // Outer Conservative Coral Tail [zKnown, 3.55] visibly SWALLOWING inner true tail (SEG 09)
      if (tOuterTail > 0.008) {
        const aOut = ease(tOuterTail);
        const zSweep = mix(zKnown + 0.02, 3.55, aOut);
        drawShadedUnder(g, ax, bellFn, zKnown, zSweep, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.44,
          a: aOut,
          steps: 64,
          lineColor: P.coral,
          st: 3.6,
          glow: 12,
        });
      }

      // Inner True Error Tail [zTrue, 3.55] glowing cyan (SEG 08)
      if (tInnerTail > 0.008) {
        const aIn = ease(tInnerTail);
        drawShadedUnder(g, ax, bellFn, zTrue, 3.55, P.cyan, {
          fillAlpha: 0.42,
          a: aIn,
          steps: 44,
          lineColor: P.cyan,
          st: 3.6,
          glow: 14,
        });
      }

      // Main emerald N(0, 1) outline
      drawCurve2D(g, ax, bellFn, {
        xMin: -0.58,
        xMax: 3.55,
        color: P.green,
        st: 4.0,
        a: aB,
        t: tBell,
        glow: 14,
        steps: 104,
      });

      // LEFT Marker: Known Cutoff 0.02*sqrt(n) (SEG 06)
      if (tMarkLeft > 0.008) {
        const aML = ease(tMarkLeft);
        const pxL = ax.px(zKnown);
        const pyL = ax.py(bellFn(zKnown));
        g.line([pxL, ax.y0, pxL, 422], P.gold, 3.2, aML, false, true, true, 10);
        drawGlowDot(g, pxL, ax.y0, 6.8, P.gold, {a: aML, glow: 14});
        drawGlowDot(g, pxL, pyL, 5.8, P.gold, {a: aML, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{0.02\\sqrt{n}}`, pxL, 396, 28, 'formula', {
          a: aML,
          glow: 12,
        });
        safeText(g, 'Closer Left Cutoff', pxL - 10, ax.y0 + 72, 21, 'gloss', {
          color: P.gold,
          a: aML,
          weight: 700,
        });
      }

      // RIGHT Marker: True Unknown Cutoff 0.01*sqrt(n)/sigma (SEG 06)
      if (tMarkRight > 0.008) {
        const aMR = ease(tMarkRight);
        const pxR = ax.px(zTrue);
        const pyR = ax.py(bellFn(zTrue));
        g.line([pxR, ax.y0, pxR, 480], P.cyan, 3.2, aMR, false, true, true, 10);
        drawGlowDot(g, pxR, ax.y0, 6.8, P.cyan, {a: aMR, glow: 14});
        drawGlowDot(g, pxR, pyR, 5.8, P.cyan, {a: aMR, glow: 12});
        g.tex(`\\frac{\\textcolor{${P.cyan}}{0.01\\sqrt{n}}}{\\textcolor{${P.cyan}}{\\sigma}}`, pxR, 434, 28, 'formula', {
          a: aMR,
          glow: 12,
        });
        safeText(g, 'Farther True Cutoff', pxR + 14, ax.y0 + 72, 21, 'gloss', {
          color: P.cyan,
          a: aMR,
          weight: 700,
        });

        // Clean horizontal ordering arrow between the two cutoffs
        const pxL = ax.px(zKnown);
        g.line([pxL + 12, 536, mix(pxL + 12, pxR - 12, aMR), 536], P.gold, 2.2, aMR * 0.82, true, false, false, 6);
      }

      // Inner Tail Ray & Label (SEG 08)
      if (tInnerTail > 0.008) {
        const aIn = ease(tInnerTail);
        const pxR = ax.px(zTrue);
        g.line([pxR, 646, mix(pxR, ax.px(3.45), aIn), 646], P.cyan, 3.0, aIn, true, true, false, 10);
        safeText(g, 'True Tail', ax.px(2.85), 622, 22, 'anchor', {
          color: P.cyan,
          a: aIn,
          weight: 700,
        });
      }

      // Outer Tail Containment Ray & Label (SEG 09)
      if (tOuterTail > 0.008) {
        const aOut = ease(tOuterTail);
        const pxL = ax.px(zKnown);
        g.line([pxL, 582, mix(pxL, ax.px(3.45), aOut), 582], P.coral, 3.4, aOut, true, true, false, 12);
        safeText(g, 'Outer Tail Swallows True Tail', ax.px(2.88), 554, 23, 'anchor', {
          color: P.coral,
          a: aOut,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s23: Question Hold #2 — Sign Trap Check (f = 0.20, sigma = 0.40 vs 1/2)
  // kind=question | frames=3652 | speechFrames=3652 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3637 (<= speechFrames - 15) -> 0 moving px across 180f hold!
  // - THREE COMPLETELY NEUTRAL, IDENTICAL P.gold option rings!
  // - (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // - NO custom countdown circle (engine mounts 3.0s #FFD43B arc automatically).
  // --------------------------------------------------------------------------
  s23_inequality_direction_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3637 <= 3652 - 15 -> 100% frozen before speechEnd & across entire 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tF = onAt(bLock, 935, 78); // SEG 03: "f[935] equals 0.20"
    const tSig = onAt(bLock, 1178, 84); // SEG 04: "variance 0.16, sigma = 0.40"
    const tBell = onAt(bLock, 1536, 96); // SEG 05: "Plugging true sigma = 0.40"
    const tZTrue = onAt(bLock, 1750, 84); // SEG 05: "true cutoff at 0.025 sqrt(n)"
    const tZBound = onAt(bLock, 2256, 84); // SEG 06: "working cutoff inward to 0.02 sqrt(n)"
    const tTailGuide = onAt(bLock, 2528, 84); // SEG 07: "Compare shaded tail areas ... out to infinity"
    const tAsk = onAt(bLock, 2879, 84); // SEG 08: "When true f is 0.20, replacing sigma by 1/2..."
    const tOpt1 = onAt(bLock, 3164, 48); // SEG 09: "overestimate[3164]" (settles 3212)
    const tOpt2 = onAt(bLock, 3370, 48); // SEG 09: "underestimate[3370]" (settles 3418)
    const tOpt3 = onAt(bLock, 3588, 42); // SEG 09: "unchanged[3596]" (settles 3630 <= 3637!)

    // ---- Top Minimalist Header (clean neutral swap when question arrives) ----
    const [hdrOut, askHdrIn] = phaseSwap(tAsk);
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Diagnostic Check  ·  Inversion Step', 960, 52, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (askHdrIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Check Bound Direction', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: askHdrIn,
        weight: 700,
      });
    }

    // ---- UPPER CONCRETE SETUP STRIP (y = 114, strictly clear of bell!) ----
    if (tF > 0.005) {
      g.tex(`\\text{Suppose } \\textcolor{${P.cyan}}{f = 0.20}`, 360, 114, 26, 'formula', {
        color: P.white,
        a: clamp(tF * 1.4),
        write: tF,
        glow: 8,
      });
    }
    if (tSig > 0.005) {
      g.tex(
        `\\operatorname{var} = 0.16,\\quad \\textcolor{${P.cyan}}{\\sigma = 0.40}`,
        960,
        114,
        26,
        'formula',
        {color: P.white, a: clamp(tSig * 1.4), write: tSig, glow: 8},
      );
    }
    if (tZBound > 0.005) {
      g.tex(`\\text{Replace } \\textcolor{${P.cyan}}{\\sigma} \\to \\textcolor{${P.gold}}{\\tfrac{1}{2}}`, 1560, 114, 26, 'formula', {
        color: P.white,
        a: clamp(tZBound * 1.4),
        write: tZBound,
        glow: 8,
      });
    }

    // ---- CENTER EMERALD BELL N(0, 1) STAGE (y = 186..476, ticks at 506 << 568 << 760!) ----
    if (tBell > 0.005) {
      const aB = ease(tBell);
      const ax = createAxes2D({
        x0: 250,
        x1: 1650,
        y0: 472,
        y1: 184,
        xRange: [-0.5, 3.6],
        yRange: [0, 0.44],
      });
      const bellFn = (z: number) => normalPdf(z, 0, 1);
      const zBound = 1.62; // z_bound = 0.02*sqrt(n) (to the LEFT)
      const zTrue = 2.26; // z_true = 0.025*sqrt(n) (to the RIGHT)

      drawCleanAxes(g, ax, {
        a: aB,
        xTicks: [0, 1, 2, 3],
        yTicks: [],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{z}`, ax.x1 + 48, ax.y0, 24, 'formula', {a: aB});

      // Subtle zero line (dashed, arrow: false!)
      g.line([ax.px(0), ax.y0, ax.px(0), ax.py(bellFn(0)) - 6], P.gloss, 1.5, aB * 0.55, false, false, true);
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, ax.px(0.56), ax.py(0.39), 26, 'formula', {
        a: aB,
        glow: 8,
      });

      // Neutral soft emerald body under bell
      drawShadedUnder(g, ax, bellFn, -0.48, 3.55, P.green, {fillAlpha: 0.14, a: aB, steps: 88});

      // NEUTRAL tail comparison outlines from both cutoffs out to infinity (ZERO spoiler color cue!)
      if (tTailGuide > 0.005) {
        const aTg = ease(tTailGuide);
        drawShadedUnder(g, ax, bellFn, zBound, 3.55, P.gloss, {fillAlpha: 0.16, a: aTg, steps: 56});
        drawShadedUnder(g, ax, bellFn, zTrue, 3.55, P.gloss, {fillAlpha: 0.16, a: aTg, steps: 42});
        g.line([ax.px(zBound), 392, mix(ax.px(zBound), ax.px(3.45), aTg), 392], P.gold, 2.2, aTg * 0.82, true, false, false, 6);
        g.line([ax.px(zTrue), 426, mix(ax.px(zTrue), ax.px(3.45), aTg), 426], P.cyan, 2.2, aTg * 0.82, true, false, false, 6);
      }

      // Main emerald N(0, 1) curve
      drawCurve2D(g, ax, bellFn, {
        xMin: -0.48,
        xMax: 3.55,
        color: P.green,
        st: 3.8,
        a: aB,
        t: tBell,
        glow: 12,
        steps: 96,
      });

      // True cutoff marker: z_true = 0.025*sqrt(n) (mathematically explicit, zero hint!)
      if (tZTrue > 0.005) {
        const aZT = ease(tZTrue);
        const pxT = ax.px(zTrue);
        g.line([pxT, ax.y0, pxT, 266], P.cyan, 3.0, aZT, false, true, true, 10);
        drawGlowDot(g, pxT, ax.y0, 6.2, P.cyan, {a: aZT, glow: 12});
        drawGlowDot(g, pxT, ax.py(bellFn(zTrue)), 5.4, P.cyan, {a: aZT, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{z_{\\text{true}} = 0.025\\sqrt{n}}`, pxT + 14, 240, 25, 'formula', {
          a: aZT,
          glow: 8,
        });
      }

      // Candidate conservative cutoff marker: z_bound = 0.02*sqrt(n) to the LEFT of z_true
      if (tZBound > 0.005) {
        const aZB = ease(tZBound);
        const pxB = ax.px(zBound);
        g.line([pxB, ax.y0, pxB, 214], P.gold, 3.0, aZB, false, true, true, 10);
        drawGlowDot(g, pxB, ax.y0, 6.2, P.gold, {a: aZB, glow: 12});
        drawGlowDot(g, pxB, ax.py(bellFn(zBound)), 5.4, P.gold, {a: aZB, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{z_{\\text{bound}} = 0.02\\sqrt{n}}`, pxB - 28, 188, 25, 'formula', {
          a: aZB,
          glow: 8,
        });
      }
    }

    // ---- QUESTION PROMPT (y = 568, strictly clear of options & timer zone!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\text{Replacing } \\textcolor{${P.cyan}}{\\sigma} \\text{ by } \\textcolor{${P.gold}}{\\tfrac{1}{2}} \\text{ does what to estimated error probability?}`,
        960,
        568,
        29,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 10},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, IDENTICAL P.gold OPTION RINGS (y = 644 / 702 << 760!) ----
    // Lowest text bottom edge: 702 + 16 = 718 << 760 -> (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
    const drawNeutralOption = (cx: number, letter: string, label: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 644, 23, P.gold, {st: 2.8, a: alpha, glow: 8});
      safeText(g, letter, cx, 644, 23, 'anchor', {color: P.gold, a: alpha, weight: 700});
      safeText(g, label, cx, 702, 24, 'anchor', {color: P.white, a: alpha, weight: 700});
    };
    drawNeutralOption(420, 'A', 'Overestimates (safe)', tOpt1);
    drawNeutralOption(960, 'B', 'Underestimates (unsafe)', tOpt2);
    drawNeutralOption(1500, 'C', 'Unchanged', tOpt3);
  },

  // --------------------------------------------------------------------------
  // s24: Zero-Spoiler Resolution & Live f = 0.20 Containment Verification
  // frames=4164, speechFrames=4068, maxAnimFinish<=4045
  // ZERO-SPOILER RULE:
  // - f = 0..213: ALL 3 option rings render 100% IDENTICAL neutral P.white + neutral header!
  // - Exact spoken answer onset f = 214 ("overestimates[214]"): smooth mix + crossfade -> P.gold!
  // --------------------------------------------------------------------------
  s24_conservative_bound_resolution: (g, b) => {
    const intro = b.intro(0.45);

    // Exact word-locked triggers from act3_sheet.txt (all finish <= 4035 << 4053!)
    const tWin = onAt(b, 214, 76); // SEG 01: exact onset "overestimates[214]"
    const tSafeTag = onAt(b, 450, 60); // SEG 01: "conservatively safe[450]"
    const tBell = onAt(b, 556, 96); // SEG 02: "Verify right on our f = 0.20 bell curve"
    const tMark02 = onAt(b, 792, 78); // SEG 03: "0.02 sqrt(n)[792] sits closer to zero"
    const tMark025 = onAt(b, 1052, 78); // SEG 03: "than 0.025 sqrt(n)[1052]"
    const tTrueTail = onAt(b, 1288, 96); // SEG 04: "captures every drop of true error region past 0.025 sqrt(n)"
    const tCushion = onAt(b, 1716, 108); // SEG 05: "plus an extra green cushion strip between 0.02 and 0.025"
    const tGuarSwap = onAt(b, 2156, 72); // SEG 06: "choosing n to force P(|Z| >= 0.02 sqrt(n)) below 5%"
    const tGuarEq1 = onAt(b, 2238, 96); // SEG 06: "P(|Z| >= 0.02 sqrt(n)) <= 0.05"
    const tGuarEq2 = onAt(b, 2660, 96); // SEG 07: "guarantees true error at f = 0.20 sits strictly lower than 5%"
    const tLabelFade = offAt(b, 3120, 52); // clears 0.025 sqrt(n) label cleanly before cushion shrinks!
    const tShrink = onAt(b, 3194, 156); // SEG 08: "at f = 1/2 does that safety cushion shrink to zero" (settles 3350)
    const tCushLblOut = offAt(b, 3230, 56); // clears Safety Cushion callout before gap closes!
    const tHalfMatch = onAt(b, 3330, 72); // SEG 08: locks exact-match callout at f = 1/2
    const tReady = onAt(b, 3670, 96); // SEG 09: "normal table stands wide open"
    const tCrumble = onAt(b, 3914, 102); // SEG 10: "watch Chebyshev's 50,000 barrier crumble" (finishes 4016 <= 4053!)

    // ---- Top Minimalist Header (100% NEUTRAL for f = 0..213!) ----
    const [hdrWhiteA, hdrGoldA] = crossfade(tWin);
    if (intro > 0.005 && hdrWhiteA > 0.005) {
      safeText(g, 'Resolution  ·  Worst-Case Sigma Check', 960, 52, 33, 'anchor', {
        color: P.white,
        a: intro * hdrWhiteA,
        weight: 700,
      });
    }
    if (intro > 0.005 && hdrGoldA > 0.005) {
      safeText(g, 'Resolution  ·  Worst-Case Sigma Check', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrGoldA,
        weight: 700,
      });
    }

    // ---- TOP STAGE (y = 114..294): phaseSwap 3 Option Rings -> Universal Guarantee Equation ----
    const [optsOut, guarIn] = phaseSwap(tGuarSwap);

    // Phase 1 (f = 0..2188): ZERO-SPOILER OPTION RESOLUTION
    if (intro > 0.004 && optsOut > 0.004) {
      const aO = intro * optsOut;
      const uWin = ease(tWin);
      const [winWhiteA, winGoldA] = crossfade(tWin);
      const dimSide = mix(1.0, 0.32, uWin);

      // Option A: Overestimates (safe) — 100% IDENTICAL neutral P.white for f = 0..213, then smooth mix + crossfade -> P.gold!
      const rWin = mix(22, 28, uWin);
      const stWin = mix(2.4, 3.6, uWin);
      const glowWin = mix(4, 16, uWin);

      if (winWhiteA > 0.005) {
        drawRing(g, 420, 146, rWin, P.white, {st: stWin, a: aO * winWhiteA, glow: glowWin});
        safeText(g, 'A', 420, 146, 23, 'anchor', {color: P.white, a: aO * winWhiteA, weight: 700});
        safeText(g, 'Overestimates (safe)', 420, 204, 24, 'anchor', {color: P.white, a: aO * winWhiteA, weight: 700});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 420, 146, rWin, P.gold, {st: stWin, a: aO * winGoldA, glow: glowWin});
        safeText(g, 'A', 420, 146, 23, 'anchor', {color: P.gold, a: aO * winGoldA, weight: 700});
        safeText(g, 'Overestimates (safe)', 420, 204, 24, 'anchor', {color: P.gold, a: aO * winGoldA, weight: 700});
      }
      if (tWin > 0.005) {
        drawCheckMark(g, 484, 146, 17, P.green, {st: 3.2, a: aO * tWin, glow: 12});
      }
      if (tSafeTag > 0.005) {
        safeText(g, 'Conservatively Safe', 420, 248, 21, 'gloss', {
          color: P.green,
          a: aO * ease(tSafeTag),
          weight: 700,
        });
      }

      // Option B: Underestimates (unsafe) — 100% IDENTICAL neutral P.white for f = 0..213, then dims & crossed out!
      drawRing(g, 960, 146, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'B', 960, 146, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, 'Underestimates (unsafe)', 960, 204, 24, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 960, 146, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }

      // Option C: Unchanged — 100% IDENTICAL neutral P.white for f = 0..213, then dims & crossed out!
      drawRing(g, 1500, 146, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'C', 1500, 146, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, 'Unchanged', 1500, 204, 24, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 1500, 146, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }
    }

    // Phase 2 (f = 2196..4164): Universal Safe Certification Equations (y = 148 & y = 240)
    if (guarIn > 0.004) {
      if (tGuarEq1 > 0.008) {
        g.tex(
          `P\\!\\left(|\\textcolor{${P.green}}{Z}| \\ge \\textcolor{${P.gold}}{0.02\\sqrt{n}}\\right) \\le \\textcolor{${P.gold}}{0.05}`,
          960,
          148,
          38,
          'formula',
          {color: P.white, a: clamp(tGuarEq1 * 1.4) * guarIn, write: tGuarEq1, glow: 14},
        );
      }
      if (tGuarEq2 > 0.008) {
        g.tex(
          `\\implies\\; P_{\\text{true}}(\\text{error}) \\;<\\; \\textcolor{${P.green}}{5\\%} \\qquad (\\forall\\, \\textcolor{${P.cyan}}{f} \\in [0, 1])`,
          960,
          236,
          35,
          'formula',
          {color: P.white, a: clamp(tGuarEq2 * 1.4) * guarIn, write: tGuarEq2, glow: 14},
        );
        g.line([510, 282, mix(510, 1410, ease(tGuarEq2)), 282], P.green, 2.2, guarIn * ease(tGuarEq2) * 0.78, false, false, false, 10);
      }
    }

    // ---- LOWER HERO STAGE (x = 200..1700, y = 356..738): Live f = 0.20 Bell & Emerald Safety Buffer ----
    if (tBell > 0.008) {
      const aB = ease(tBell);
      const ax = createAxes2D({
        x0: 210,
        x1: 1690,
        y0: 736,
        y1: 356,
        xRange: [-0.5, 3.6],
        yRange: [0, 0.44],
      });
      const bellFn = (z: number) => normalPdf(z, 0, 1);

      const zBound = 1.56; // fixed 0.02*sqrt(n)
      const zTrue = mix(2.26, zBound, ease(tShrink)); // glides smoothly from 0.025*sqrt(n) -> 0.02*sqrt(n) at f = 1/2!

      drawCleanAxes(g, ax, {
        a: aB,
        xTicks: [0, 1, 2, 3],
        yTicks: [],
        showY: false,
        tickSize: 21,
        tickOffset: 28,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{z}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: aB});

      // Zero axis symmetry line (dashed, arrow: false!)
      g.line([ax.px(0), ax.y0, ax.px(0), ax.py(bellFn(0)) - 10], P.gloss, 1.6, aB * 0.6, false, false, true);

      // Left-pocket state anchor cleanly ABOVE bell peak (y=342 vs crest y=391 -> 49px clear!)
      const [f20Out, f50In] = phaseSwap(tShrink);
      if (f20Out > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{f = 0.20,\\; \\sigma = 0.40}`, 450, 342, 26, 'formula', {
          a: aB * f20Out,
          glow: 8,
        });
      }
      if (f50In > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{f = 0.50,\\; \\sigma = 0.50}\\;\\text{ (worst case)}`, 510, 342, 26, 'formula', {
          color: P.gloss,
          a: aB * f50In,
          glow: 10,
        });
      }

      // Soft ambient bell body
      drawShadedUnder(g, ax, bellFn, -0.48, 3.55, P.green, {fillAlpha: 0.12, a: aB, steps: 92});

      // True Error Tail past zTrue in luminous coral (SEG 04..10)
      if (tTrueTail > 0.008) {
        const aTt = ease(tTrueTail);
        drawShadedUnder(g, ax, bellFn, zTrue, 3.55, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.48,
          a: aTt,
          steps: 56,
          lineColor: P.coral,
          st: 3.6,
          glow: 12,
        });
      }

      // EXTRA EMERALD SAFETY CUSHION STRIP between 0.02*sqrt(n) and zTrue (pure emerald, shrinks to 0 at f = 1/2!)
      if (tCushion > 0.008 && zTrue - zBound > 0.015) {
        const aCu = ease(tCushion);
        const zCurEnd = mix(zBound + 0.01, zTrue, aCu);
        drawShadedUnder(g, ax, bellFn, zBound, zCurEnd, P.green, {
          fill2: P.green,
          fillAlpha: 0.52,
          a: aCu,
          steps: 44,
          lineColor: P.green,
          st: 3.8,
          glow: 14,
        });
      }

      // Main emerald N(0, 1) outline
      drawCurve2D(g, ax, bellFn, {
        xMin: -0.48,
        xMax: 3.55,
        color: P.green,
        st: 4.0,
        a: aB,
        t: tBell,
        glow: 14,
        steps: 104,
      });

      // Fixed Golden Cutoff 0.02*sqrt(n) (SEG 03)
      if (tMark02 > 0.008) {
        const aM02 = ease(tMark02);
        const pxB = ax.px(zBound);
        g.line([pxB, ax.y0, pxB, 420], P.gold, 3.2, aM02, false, true, true, 10);
        drawGlowDot(g, pxB, ax.y0, 6.4, P.gold, {a: aM02, glow: 14});
        drawGlowDot(g, pxB, ax.py(bellFn(zBound)), 5.8, P.gold, {a: aM02, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{0.02\\sqrt{n}}`, pxB, 392, 27, 'formula', {
          a: aM02,
          glow: 10,
        });
      }

      // Dynamic Cyan Cutoff zTrue (starts at 0.025*sqrt(n), smoothly merges onto 0.02*sqrt(n) at f = 1/2!)
      if (tMark025 > 0.008) {
        const aM025 = ease(tMark025);
        const pxT = ax.px(zTrue);
        g.line([pxT, ax.y0, pxT, 480], P.cyan, 3.0, aM025 * mix(1.0, 0.35, ease(tShrink)), false, true, true, 10);
        drawGlowDot(g, pxT, ax.y0, 6.2, P.cyan, {a: aM025, glow: 12});
        drawGlowDot(g, pxT, ax.py(bellFn(zTrue)), 5.4, P.cyan, {a: aM025, glow: 10});

        // Explicit 0.025*sqrt(n) label fades cleanly out BEFORE line slides leftward -> 0 collision!
        if (tLabelFade > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{0.025\\sqrt{n}}`, ax.px(2.26) + 12, 452, 26, 'formula', {
            a: aM025 * tLabelFade,
            glow: 10,
          });
        }
      }

      // True Error Tail callout (right pocket)
      if (tTrueTail > 0.008) {
        const aTt = ease(tTrueTail);
        const pTail: Point = [ax.px(2.68), ax.py(bellFn(2.68)) + 10];
        drawCalloutArc(g, [1525, 578], pTail, {
          bend: 0.16,
          color: P.coral,
          st: 2.4,
          a: aTt,
          t: tTrueTail,
          glow: 8,
        });
        safeText(g, 'True Error Tail', 1560, 550, 23, 'anchor', {
          color: P.coral,
          a: aTt,
          weight: 700,
        });
      }

      // Extra Emerald Safety Cushion Callout (fades cleanly out as cushion shrinks to 0 at f = 1/2!)
      if (tCushion > 0.008 && tCushLblOut > 0.008) {
        const aCu = ease(tCushion) * tCushLblOut;
        const pCush: Point = [ax.px(1.88), ax.py(bellFn(1.88) * 0.55)];
        drawCalloutArc(g, [1390, 444], pCush, {
          bend: -0.18,
          color: P.green,
          st: 2.6,
          a: aCu,
          t: tCushion,
          glow: 10,
        });
        safeText(g, 'Extra Safety Cushion', 1485, 422, 24, 'anchor', {
          color: P.green,
          a: aCu,
          weight: 700,
        });
      }

      // Exact-Match Lock Callout once cushion shrinks cleanly to zero at f = 1/2 (SEG 08)
      if (tHalfMatch > 0.008) {
        const aHm = ease(tHalfMatch);
        const pMeet: Point = [ax.px(zBound) + 10, ax.py(bellFn(zBound)) - 8];
        drawCalloutArc(g, [1338, 434], pMeet, {
          bend: -0.14,
          color: P.gold,
          st: 2.4,
          a: aHm,
          t: tHalfMatch,
          glow: 10,
        });
        g.tex(`\\text{Cushion} = 0 \\text{ at } \\textcolor{${P.gold}}{f = 1/2}`, 1492, 422, 24, 'formula', {
          color: P.gold,
          a: aHm,
          glow: 10,
        });
      }
    }

    // ---- BOTTOM CLOSING VICTORY STATUS BAR (y = 832 << 885, SEG 09-10) ----
    if (tReady > 0.008) {
      const aRd = ease(tReady);
      const [rdOut, crIn] = phaseSwap(tCrumble);
      if (rdOut > 0.008) {
        drawCheckMark(g, 716, 832, 16, P.green, {st: 3.0, a: aRd * rdOut, glow: 10});
        safeText(g, 'Sigma Eliminated  ·  Normal Table Open', 986, 832, 25, 'anchor', {
          color: P.green,
          a: aRd * rdOut,
          weight: 700,
        });
      }
      if (crIn > 0.008) {
        drawCheckMark(g, 682, 832, 16, P.gold, {st: 3.0, a: crIn, glow: 12});
        safeText(g, 'Ready to Shatter Chebyshev 50,000 Barrier', 986, 832, 25, 'anchor', {
          color: P.gold,
          a: crIn,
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
