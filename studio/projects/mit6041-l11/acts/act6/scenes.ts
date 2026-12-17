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
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  ease,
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
// Exact Analytical Models & Empirically Whitened Geometry Helpers (ZERO g.rect())
// ============================================================================

/** Deterministic Halton radical inverse in prime base for low-discrepancy scatter clouds. */
function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

/**
 * Generates an empirically whitened deterministic bivariate standard cloud (u_i, v_i):
 *   mean(u) = mean(v) = 0,  var(u) = var(v) = 1,  cov(u, v) = 0  (exact to 1e-12!)
 * Therefore for ANY target rho in [-1, +1]:
 *   x_i = u_i,   y_i = rho * u_i + sqrt(1 - rho^2) * v_i
 * achieves EXACT empirical correlation = rho, EXACT residual variance = 1 - rho^2,
 * and collapses to a razor-sharp straight line with ZERO scatter at |rho| = 1.
 */
function buildWhitenedCloud(count: number, offset = 7): readonly [number, number][] {
  const rawU: number[] = [];
  const rawV: number[] = [];
  for (let i = 0; i < count; i++) {
    const h1 = 0.025 + 0.95 * halton(i + offset, 2);
    const h2 = 0.025 + 0.95 * halton(i + offset, 3);
    // Box-Muller with soft radius cap so no outlier ever exits clean plot bounds
    const r = Math.min(2.38, Math.sqrt(-2 * Math.log(h1)));
    const ang = 2 * Math.PI * h2;
    rawU.push(r * Math.cos(ang));
    rawV.push(r * Math.sin(ang));
  }
  const n = rawU.length;
  const meanU = rawU.reduce((s, x) => s + x, 0) / n;
  const meanV = rawV.reduce((s, y) => s + y, 0) / n;
  const cu = rawU.map((x) => x - meanU);
  const cv = rawV.map((y) => y - meanV);

  const sdU = Math.sqrt(cu.reduce((s, x) => s + x * x, 0) / n) || 1;
  const u = cu.map((x) => x / sdU);

  // Gram-Schmidt orthogonalization of v against u
  const proj = cv.reduce((s, y, idx) => s + y * u[idx], 0) / n;
  const vOrth = cv.map((y, idx) => y - proj * u[idx]);
  const sdV = Math.sqrt(vOrth.reduce((s, y) => s + y * y, 0) / n) || 1;
  const v = vOrth.map((y) => y / sdV);

  return u.map((ui, idx) => [ui, v[idx]] as const);
}

const CLOUD_128 = buildWhitenedCloud(128, 11);
const CLOUD_96 = buildWhitenedCloud(96, 23);
const CLOUD_64 = buildWhitenedCloud(64, 37);
const CLOUD_36 = buildWhitenedCloud(36, 53);

/** Closed circle/ellipse polyline points. */
function ellipsePoints(cx: number, cy: number, rx: number, ry: number, segs = 56): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Smooth circular arc polyline points in screen coordinates (angle 0 = +x, positive = CCW math / up on screen). */
function mathArcPoints(
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  segs = 36,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy - Math.sin(th) * r]);
  }
  return pts;
}

/** Exact 1-sigma (or k-sigma) covariance contour polygon for (muX, muY, sx, sy, rho) on a 2D axis. */
function covEllipsePoints(
  ax: Axes2D,
  muX: number,
  muY: number,
  sx: number,
  sy: number,
  rho: number,
  k = 1.5,
  segs = 64,
): Point[] {
  const r = Math.max(-0.999, Math.min(0.999, rho));
  const sq = Math.sqrt(Math.max(0, 1 - r * r));
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const cu = Math.cos(th);
    const cv = Math.sin(th);
    const xv = muX + k * sx * cu;
    const yv = muY + k * sy * (r * cu + sq * cv);
    pts.push([ax.px(xv), ax.py(yv)]);
  }
  return pts;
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

/** Axis-aligned translucent strip drawn strictly via g.poly (ZERO g.rect() box-slop). */
function drawPolyStrip(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    line,
    fillAlpha = 0.12,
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

/** Crisp vertical curly brace along x spanning [y0, y1] (pure Bezier + line). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    side = 'right' as 'left' | 'right',
    depth = 15,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const span = bot - top;
  if (a <= 0.01 || span < 18) return;
  const s = side === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.16);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});
  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (bot - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, bot - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, bot - r], [xMid, bot - r * 0.4], [xMid, bot], [x, bot], color, {st, a, glow});
}

/** Crisp geometric right-angle corner mark between two orthogonal unit directions. */
function drawRightAngleCorner(
  g: Stage,
  vx: number,
  vy: number,
  ux: number,
  uy: number,
  wx: number,
  wy: number,
  size: number,
  color: string,
  a = 1,
  glow = 8,
): void {
  if (a <= 0.01) return;
  const p1: Point = [vx + ux * size, vy + uy * size];
  const p2: Point = [vx + (ux + wx) * size, vy + (uy + wy) * size];
  const p3: Point = [vx + wx * size, vy + wy * size];
  g.path([p1, p2, p3], color, 2.4, clamp(a), false, false, glow);
}

/** Crisp signed formatting (invariant token skeleton for hard-cuts.ts). */
function fmtSigned(v: number, digits = 2): string {
  const clean = Math.abs(v) < 5e-4 ? 0 : v;
  const sign = clean < 0 ? '-' : '+';
  return `${sign}${Math.abs(clean).toFixed(digits)}`;
}

/**
 * Miniature exact-correlation scatter plot (used in s44 5-landmark gallery & slope-vs-tightness).
 * Pure geometry, zero boxes, 1:1 coordinate frame, exact whitened cloud.
 */
function drawMiniScatter(
  g: Stage,
  cx: number,
  cy: number,
  halfW: number,
  rho: number,
  color: string,
  {
    a = 1,
    activeGlow = 0,
    slopeScale = 1,
    showLine = true,
  }: {
    a?: number;
    activeGlow?: number;
    slopeScale?: number;
    showLine?: boolean;
  } = {},
): void {
  if (a <= 0.008) return;
  const sq = Math.sqrt(Math.max(0, 1 - rho * rho));
  const scale = halfW / 2.75;

  // Crisp centered hairline axes (solid arrows on solid axes)
  g.line([cx - halfW, cy, cx + halfW, cy], P.axis, 1.3, a * 0.72, false, false, false, 0);
  g.line([cx, cy + halfW, cx, cy - halfW], P.axis, 1.3, a * 0.72, false, false, false, 0);

  // Subtle circular halo when actively highlighted
  if (activeGlow > 0.02) {
    drawRing(g, cx, cy, halfW * 1.05, color, {st: 2.0, a: a * activeGlow * 0.75, glow: 10});
  }

  // Reference line for non-zero rho
  if (showLine && Math.abs(rho) > 0.05) {
    const m = rho * slopeScale;
    const xEnd = Math.min(2.45, 2.35 / Math.max(0.25, Math.abs(m)));
    const yEnd = m * xEnd;
    g.line(
      [cx - xEnd * scale, cy + yEnd * scale, cx + xEnd * scale, cy - yEnd * scale],
      color,
      Math.abs(rho) > 0.98 ? 2.4 : 1.5,
      a * (0.35 + 0.55 * Math.abs(rho)),
      false,
      false,
      Math.abs(rho) < 0.98,
      activeGlow * 8,
    );
  }

  // Exact whitened scatter points
  const dotR = 2.4 + activeGlow * 0.9;
  for (const [u, v] of CLOUD_36) {
    const xv = u;
    const yv = (rho * u + sq * v) * slopeScale;
    if (Math.abs(xv) > 2.65 || Math.abs(yv) > 2.65) continue;
    g.dot(cx + xv * scale, cy - yv * scale, dotR, color, a * (0.72 + 0.26 * activeGlow), false, activeGlow * 5);
  }
}

// ============================================================================
// ACT 6 SCENES — CORRELATION COEFFICIENT, CAUCHY-SCHWARZ, LAW OF COSINES,
// ARCHIVAL PLATE III (§4.2) & LECTURE 11 GRAND CONSTELLATION
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Standardizing Into the Correlation Coefficient
  // frames=4192 | speechFrames=4153 | maxAnimFinish<=4138
  // --------------------------------------------------------------------------
  s41_standardization_correlation_def: (g, b) => {
    const intro = b.intro(0.5);
    const tPosSigma = onAt(b, 557, 68); // "sigma sub X and sigma sub Y are strictly positive[557..712]"
    const tDefTilde = onAt(b, 1180, 96); // "Define X tilde ... and Y tilde[1180..1667]"
    const tCenter = onAt(b, 1793, 124); // "centers the scatter cloud on the origin[1793..1918]"
    const tRescale = onAt(b, 1976, 128); // "rescales both axes to unit spread[1976..2093]"
    const tUnitProps = onAt(b, 2321, 76); // "dimensionless with mean zero and variance one[2321..2468]"
    const tExpProd = onAt(b, 2605, 84); // "expected product E[X tilde Y tilde][2605..2764]"
    const tPullOut = onAt(b, 2856, 84); // "Pulling sigma_X and sigma_Y outside[2856..2987]"
    const tRhoHero = onAt(b, 3371, 96); // "rho = cov(X, Y) / (sigma_X sigma_Y)[3371..3650]"
    const tUnitsCancel = onAt(b, 3794, 88); // "Units cancel cleanly ... sign identical[3794..4105]" (settles 3882 <= 4138)

    const [axRawOut, axStdIn] = phaseSwap(tRescale);
    const [expRawOut, expCovIn] = phaseSwap(tPullOut);
    const centerU = ease(tCenter);
    const rescaleU = ease(tRescale);

    // Top Hero Header (y = 66)
    g.tex(
      `\\text{Dimensionless Standardization} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\rho(X, Y)}`,
      960,
      66,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT 1:1 GEOMETRIC STAGE: x in [-3.4, 5.8], y in [-3.0, 3.6] (pxPerUnit = 92)
    const ax = createAxes2D({
      x0: 150,
      x1: 996,
      y0: 768,
      y1: 161,
      xRange: [-3.4, 5.8],
      yRange: [-3.0, 3.6],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);

    // Quadrant sign washes fade in smoothly at expected product E[X~ Y~]
    if (tExpProd > 0.008) {
      const qa = 0.085 * tExpProd;
      drawPolyStrip(g, ox, ax.y1 + 8, ax.x1 - 4, oy, {fill: P.green, fillAlpha: qa, a: tExpProd});
      drawPolyStrip(g, ax.x0 + 4, oy, ox, ax.y0 - 4, {fill: P.green, fillAlpha: qa, a: tExpProd});
      drawPolyStrip(g, ax.x0 + 4, ax.y1 + 8, ox, oy, {fill: P.coral, fillAlpha: qa, a: tExpProd});
      drawPolyStrip(g, ox, oy, ax.x1 - 4, ax.y0 - 4, {fill: P.coral, fillAlpha: qa, a: tExpProd});
      g.tex(`+`, ax.px(2.4), ax.py(2.35), 28, 'formula', {color: P.green, a: tExpProd * 0.72});
      g.tex(`+`, ax.px(-2.4), ax.py(-2.25), 28, 'formula', {color: P.green, a: tExpProd * 0.72});
      g.tex(`-`, ax.px(-2.4), ax.py(2.35), 28, 'formula', {color: P.coral, a: tExpProd * 0.72});
      g.tex(`-`, ax.px(2.4), ax.py(-2.25), 28, 'formula', {color: P.coral, a: tExpProd * 0.72});
    }

    // Main axes passing strictly through (0, 0)
    g.line([ax.x0, oy, ax.x1 + 18, oy], P.gloss, 2.2, intro * 0.9, true, true);
    g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.2, intro * 0.9, true, true);
    for (const tv of [-2, -1, 1, 2, 3, 4]) {
      const sx = ax.px(tv);
      g.line([sx, oy - 5, sx, oy + 5], P.axis, 1.5, intro * 0.75);
      if (tv === -1 || tv === 1 || tv === 2 || tv === 4) {
        g.tex(String(tv), sx, oy + 24, 19, 'formula', {color: P.gloss, a: intro * 0.78});
      }
    }
    for (const tv of [-2, -1, 1, 2, 3]) {
      const sy = ax.py(tv);
      g.line([ox - 5, sy, ox + 5, sy], P.axis, 1.5, intro * 0.75);
      if (tv === -1 || tv === 1 || tv === 2) {
        g.tex(String(tv), ox - 20, sy, 19, 'formula', {color: P.gloss, a: intro * 0.78});
      }
    }

    // Axis labels swap cleanly: (X [m], Y [kg]) -> (\tilde{X}, \tilde{Y})
    if (intro > 0.008 && axRawOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{X}\\;(\\text{m})`, ax.x1 - 24, oy - 26, 22, 'formula', {
        color: P.gloss,
        a: intro * axRawOut,
      });
      g.tex(`\\textcolor{${P.gold}}{Y}\\;(\\text{kg})`, ox + 54, ax.y1 - 4, 22, 'formula', {
        color: P.gloss,
        a: intro * axRawOut,
      });
    }
    if (axStdIn > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\tilde{X}}`, ax.x1 + 32, oy, 26, 'formula', {a: axStdIn, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\tilde{Y}}`, ox, ax.y1 - 30, 26, 'formula', {a: axStdIn, glow: 8});
    }

    // Live raw -> centered -> unit-spread cloud transformation (rho = +0.76 exact!)
    const RHO_EX = 0.76;
    const SQ_EX = Math.sqrt(1 - RHO_EX * RHO_EX);
    const curMuX = mix(2.55, 0.0, centerU);
    const curMuY = mix(1.75, 0.0, centerU);
    const curSx = mix(1.42, 1.0, rescaleU);
    const curSy = mix(0.62, 1.0, rescaleU);

    // Ghost outline at original raw location (dims cleanly during translation)
    if (centerU > 0.01) {
      const ghostA = centerU * offAt(b, 2540, 48) * 0.34;
      if (ghostA > 0.008) {
        const gPts = covEllipsePoints(ax, 2.55, 1.75, 1.42, 0.62, RHO_EX, 1.55);
        g.path(gPts, P.axis, 1.6, ghostA, false, true, 0);
        // Dashed translation vector from raw mean to origin (arrow = false on dashed line!)
        g.line([ax.px(2.55), ax.py(1.75), ox, oy], P.gold, 2.0, ghostA * 1.9, false, false, true, 6);
        drawGlowDot(g, ax.px(2.55), ax.py(1.75), 4.5, P.axis, {a: ghostA * 1.8, glow: 0});
      }
    }

    // Unit-spread reference circle (radius 1.55 sigma) appears when rescaling completes
    if (rescaleU > 0.02) {
      const unitCircle = covEllipsePoints(ax, 0, 0, 1.0, 1.0, 0, 1.55);
      g.path(unitCircle, P.purple, 1.6, rescaleU * 0.44, false, true, 4);
      // Unit spread tick highlight markers at x = ±1 and y = ±1
      drawGlowDot(g, ax.px(1), oy, 4.5, P.cyan, {a: rescaleU * 0.9, glow: 8});
      drawGlowDot(g, ax.px(-1), oy, 4.5, P.cyan, {a: rescaleU * 0.9, glow: 8});
      drawGlowDot(g, ox, ax.py(1), 4.5, P.gold, {a: rescaleU * 0.9, glow: 8});
      drawGlowDot(g, ox, ax.py(-1), 4.5, P.gold, {a: rescaleU * 0.9, glow: 8});
    }

    // Live 1.55-sigma covariance ellipse enveloping the moving cloud
    const ellPts = covEllipsePoints(ax, curMuX, curMuY, curSx, curSy, RHO_EX, 1.55);
    const [ellCyanA, ellGoldA] = crossfade(rescaleU);
    if (ellCyanA > 0.01) {
      g.poly(ellPts, {fill: P.cyan, fillAlpha: 0.08 * ellCyanA, a: intro, st: 0, main: false});
      g.path(ellPts, P.cyan, 2.4, intro * 0.85 * ellCyanA, true, false, 8);
    }
    if (ellGoldA > 0.01) {
      g.poly(ellPts, {fill: P.gold, fillAlpha: 0.09 * ellGoldA, a: intro, st: 0, main: false});
      g.path(ellPts, P.gold, 2.5, intro * 0.9 * ellGoldA, true, false, 10);
    }

    // 96 empirically whitened scatter dots with smooth color transition at E[X~ Y~]
    const [dotNeutralA, dotSignA] = crossfade(tExpProd);
    for (const [u, v] of CLOUD_96) {
      const yt = RHO_EX * u + SQ_EX * v;
      const px = ax.px(curMuX + curSx * u);
      const py = ax.py(curMuY + curSy * yt);
      if (px < ax.x0 || px > ax.x1 || py < ax.y1 || py > ax.y0) continue;
      if (dotNeutralA > 0.01) {
        g.dot(px, py, 3.8, P.lightCyan, intro * 0.88 * dotNeutralA, false, 4);
      }
      if (dotSignA > 0.01) {
        const signCol = u * yt >= 0 ? P.green : P.coral;
        g.dot(px, py, 4.0, signCol, intro * 0.94 * dotSignA, false, 6);
      }
    }

    // Live mean crosshair (E[X], E[Y]) gliding smoothly to (0, 0)
    const mxPx = ax.px(curMuX);
    const myPx = ax.py(curMuY);
    drawCross(g, mxPx, myPx, 8, P.gold, {st: 2.5, a: intro * 0.95, glow: 10});
    if (intro > 0.008 && axRawOut > 0.008) {
      g.tex(`(\\mathbb{E}[X],\\, \\mathbb{E}[Y])`, mxPx + 10, myPx - 148, 21, 'formula', {
        color: P.gold,
        a: intro * axRawOut * offAt(b, 1750, 40),
        glow: 6,
      });
      // Initial std-dev spread braces around raw cloud before centering
      const braceA = tPosSigma * offAt(b, 1740, 44);
      if (braceA > 0.008) {
        drawBrace(g, ax.px(2.55 - 1.42), ax.px(2.55 + 1.42), ax.py(0.75) + 18, {
          dir: 'down',
          depth: 13,
          color: P.cyan,
          st: 2.1,
          a: braceA,
        });
        g.tex(`2\\sigma_X`, ax.px(2.55), ax.py(0.75) + 54, 21, 'formula', {color: P.cyan, a: braceA});
        drawVerticalBrace(g, ax.px(4.78), ax.py(1.75 + 0.62), ax.py(1.75 - 0.62), {
          side: 'right',
          depth: 13,
          color: P.gold,
          st: 2.1,
          a: braceA,
        });
        g.tex(`2\\sigma_Y`, ax.px(4.78) + 46, ax.py(1.75), 21, 'formula', {color: P.gold, a: braceA});
      }
    }

    // Stage caption beneath plot (y = 816, spotless clearance above y=885!)
    if (tUnitProps > 0.008) {
      safeText(g, 'Centered at Origin · Unit Spread on Both Axes', 575, 816, 21, 'anchor', {
        color: P.gloss,
        a: tUnitProps * 0.92,
        weight: 700,
      });
    }

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([1088, 134, 1088, 834], P.axis, 1.3, intro * 0.44, false, false, true);

    // RIGHT DERIVATION COLUMN (x in [1120..1865], cx = 1492)
    const rCx = 1492;

    // Row 1 (y = 172): Positive standard deviations requirement
    if (tPosSigma > 0.008) {
      g.tex(
        `\\text{Require: }\\; \\textcolor{${P.cyan}}{\\sigma_X > 0}, \\qquad \\textcolor{${P.gold}}{\\sigma_Y > 0}`,
        rCx,
        172,
        28,
        'formula',
        {color: P.white, a: clamp(tPosSigma * 1.4), write: tPosSigma, glow: 8},
      );
      drawVelvetRule(g, 1145, 1840, 216, P.axis, {a: tPosSigma * 0.45, glow: 0});
    }

    // Row 2 (y = 282): Standardized variables X~, Y~
    if (tDefTilde > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\tilde{X}} = \\frac{X - \\mathbb{E}[X]}{\\sigma_X}, \\qquad \\textcolor{${P.gold}}{\\tilde{Y}} = \\frac{Y - \\mathbb{E}[Y]}{\\sigma_Y}`,
        rCx,
        282,
        30,
        'formula',
        {color: P.white, a: clamp(tDefTilde * 1.4), write: tDefTilde, glow: 10},
      );
    }

    // Row 3 (y = 384): Zero mean, unit variance, dimensionless
    if (tUnitProps > 0.008) {
      g.tex(
        `\\mathbb{E}[\\tilde{X}] = \\mathbb{E}[\\tilde{Y}] = 0, \\qquad \\operatorname{var}(\\tilde{X}) = \\operatorname{var}(\\tilde{Y}) = 1`,
        rCx,
        384,
        24,
        'formula',
        {color: P.lightCyan, a: clamp(tUnitProps * 1.4), write: tUnitProps, glow: 6},
      );
      drawVelvetRule(g, 1145, 1840, 426, P.axis, {a: tUnitProps * 0.45, glow: 0});
    }

    // Row 4 (y = 492): Expected product phaseSwap -> pulling sigma_X, sigma_Y outside
    if (tExpProd > 0.008 && expRawOut > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{\\tilde{X}}\\,\\textcolor{${P.gold}}{\\tilde{Y}}] = \\mathbb{E}\\!\\left[\\frac{X - \\mathbb{E}[X]}{\\sigma_X}\\cdot\\frac{Y - \\mathbb{E}[Y]}{\\sigma_Y}\\right]`,
        rCx,
        492,
        27,
        'formula',
        {color: P.white, a: clamp(tExpProd * 1.4) * expRawOut, write: tExpProd, glow: 8},
      );
    }
    if (expCovIn > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{\\tilde{X}}\\,\\textcolor{${P.gold}}{\\tilde{Y}}] = \\frac{\\mathbb{E}[(X - \\mathbb{E}[X])(Y - \\mathbb{E}[Y])]}{\\textcolor{${P.cyan}}{\\sigma_X}\\,\\textcolor{${P.gold}}{\\sigma_Y}}`,
        rCx,
        492,
        27,
        'formula',
        {color: P.white, a: expCovIn, glow: 8},
      );
    }

    // Row 5 (y = 582..724): Hero Correlation Definition Band (velvet rules, ZERO g.rect)
    if (tRhoHero > 0.008) {
      drawPolyStrip(g, 1138, 582, 1846, 722, {
        fill: P.gold,
        fillAlpha: 0.12 * tRhoHero,
        st: 0,
        a: tRhoHero,
      });
      drawVelvetRule(g, 1138, 1846, 580, P.gold, {a: tRhoHero * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1138, 1846, 724, P.gold, {a: tRhoHero * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.gold}}{\\rho(X, Y)} = \\frac{\\textcolor{${P.green}}{\\operatorname{cov}(X, Y)}}{\\textcolor{${P.cyan}}{\\sigma_X}\\,\\textcolor{${P.gold}}{\\sigma_Y}}`,
        rCx,
        652,
        42,
        'formula',
        {color: P.white, a: clamp(tRhoHero * 1.4), write: tRhoHero, glow: 14},
      );
    }

    // Row 6 (y = 790): Units cancel + sign preservation
    if (tUnitsCancel > 0.008) {
      g.tex(
        `\\frac{\\text{unit}_X \\cdot \\text{unit}_Y}{\\text{unit}_X \\cdot \\text{unit}_Y} = 1 \\qquad\\cdot\\qquad \\operatorname{sign}(\\rho) = \\operatorname{sign}(\\operatorname{cov})`,
        rCx,
        790,
        23,
        'formula',
        {color: P.green, a: clamp(tUnitsCancel * 1.4), write: tUnitsCancel, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s42: Scale and Shift Invariance Under Unit Conversions
  // frames=4147 | speechFrames=4108 | maxAnimFinish<=4093
  // --------------------------------------------------------------------------
  s42_scale_invariance_rho: (g, b) => {
    const intro = b.intro(0.5);
    const tMapDef = onAt(b, 432, 72); // "linear map aX + b with nonzero scaling factor a[432..665]"
    const tMeters = onAt(b, 766, 108); // "switching meters to millimeters[766..836]"
    const tCelsius = onAt(b, 889, 108); // "converting Celsius into Fahrenheit[889..965]"
    const tNum = onAt(b, 1154, 92); // "cov(aX + b, Y) = a cov(X, Y)[1154..1498]"
    const tDen = onAt(b, 1685, 96); // "std dev of aX + b = |a| sigma_X[1685..2058]"
    const tRatio = onAt(b, 2256, 98); // "rho(aX + b, Y) = (a / |a|) rho(X, Y)[2256..2778]"
    const tPosCase = onAt(b, 2884, 88); // "For positive a, a/|a| = +1, rho unchanged[2884..3230]"
    const tNegFlip = onAt(b, 3320, 155); // "For negative a, reversing axis flips rho to -rho[3320..3559]"
    const tNegRule = onAt(b, 3442, 88); // "flips rho cleanly to minus rho[3442..3673]"
    const tNextFence = onAt(b, 3812, 88); // "Next we prove universal fence [-1, +1][3812..4082]" (settles 3900 <= 4093)

    // Smooth continuous affine X -> a*X + b choreography (zero snaps, settles by f=3475!)
    const uM = ease(tMeters);
    const uC = ease(tCelsius);
    const uPos = ease(tPosCase);
    const uNeg = ease(tNegFlip);

    // Piecewise C^1 trajectory of scale factor a and shift b:
    //   initial: (a=1.0, b=0.0)
    //   meters->mm: a glides 1.0 -> 1.80
    //   C->F: shift b glides 0.0 -> +1.15
    //   positive a highlight: gentle return b -> 0.35, a -> 1.45
    //   negative a flip: b -> 0.0, a mirrors smoothly +1.45 -> -1.45!
    const aScale = 1.0 + 0.80 * uM - 0.35 * uPos - 2.90 * uNeg;
    const bShift = 1.15 * uC - 0.80 * uPos - 0.35 * uNeg;

    const RHO_BASE = 0.78;
    const SQ_BASE = Math.sqrt(1 - RHO_BASE * RHO_BASE);
    // Smooth color crossfade & strict zero-overlap rho sign handoff centered at aScale = 0 (tNegFlip = uNeg = 0.50)
    const signFlipT = clamp((tNegFlip - 0.42) / 0.16);
    const [posColA, negColA] = crossfade(signFlipT);
    const [rhoPosA, rhoNegA] = phaseSwap(signFlipT);

    // Top Hero Header
    g.tex(
      `\\text{Affine Stress Test: }\\; \\textcolor{${P.cyan}}{X} \\;\\longmapsto\\; \\textcolor{${P.gold}}{aX + b} \\quad (a \\neq 0)`,
      960,
      66,
      36,
      'formula',
      {color: P.white, a: intro * clamp(0.55 + 0.45 * tMapDef), glow: 10},
    );

    // LEFT LIVE AFFINE TRANSFORM STAGE (x in [110..1030], y in [195..745])
    const ax = createAxes2D({
      x0: 135,
      x1: 1015,
      y0: 740,
      y1: 215,
      xRange: [-4.6, 4.6],
      yRange: [-2.75, 2.75],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);

    // Subtle mirror axis highlight during negative-a reflection
    if (uNeg > 0.01) {
      const mirrorPulse = Math.sin(uNeg * Math.PI);
      g.line([ox, ax.y1 - 8, ox, ax.y0 + 8], P.coral, 3.0, (0.3 + 0.65 * mirrorPulse) * uNeg, false, false, false, 14);
    }

    // Coordinate axes through origin
    g.line([ax.x0, oy, ax.x1 + 16, oy], P.gloss, 2.2, intro * 0.88, true, true);
    g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.2, intro * 0.88, true, true);
    for (const tv of [-4, -2, 2, 4]) {
      const sx = ax.px(tv);
      g.line([sx, oy - 5, sx, oy + 5], P.axis, 1.5, intro * 0.72);
    }
    for (const tv of [-2, -1, 1, 2]) {
      const sy = ax.py(tv);
      g.line([ox - 5, sy, ox + 5, sy], P.axis, 1.5, intro * 0.72);
    }
    g.tex(`\\textcolor{${P.gold}}{aX + b}`, ax.x1 - 24, oy + 32, 23, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.cyan}}{Y}`, ox + 24, ax.y1 - 6, 24, 'formula', {a: intro * 0.92});

    // Live Telemetry Bar cleanly above plot (y = 152): Cov scales by a, while Rho stays LOCKED!
    const liveCov = RHO_BASE * aScale;
    const covStr = fmtSigned(liveCov, 2);
    if (posColA > 0.01) {
      g.tex(`\\operatorname{cov} = \\textcolor{${P.gold}}{${covStr}}`, 340, 152, 26, 'formula', {
        color: P.white,
        a: intro * posColA,
        glow: 6,
      });
    }
    if (negColA > 0.01) {
      g.tex(`\\operatorname{cov} = \\textcolor{${P.coral}}{${covStr}}`, 340, 152, 26, 'formula', {
        color: P.white,
        a: intro * negColA,
        glow: 6,
      });
    }
    if (rhoPosA > 0.01) {
      g.tex(`\\rho = \\textcolor{${P.green}}{+0.78}`, 765, 152, 30, 'formula', {
        color: P.white,
        a: intro * rhoPosA,
        glow: 12,
      });
    }
    if (rhoNegA > 0.01) {
      g.tex(`\\rho = \\textcolor{${P.coral}}{-0.78}`, 765, 152, 30, 'formula', {
        color: P.white,
        a: intro * rhoNegA,
        glow: 12,
      });
    }

    // Live 1.5-sigma covariance ellipse morphing continuously through stretch, shift & mirror flip
    const ellPts: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      const u = 1.45 * Math.cos(th);
      const v = 1.45 * Math.sin(th);
      const xv = aScale * u + bShift;
      const yv = RHO_BASE * u + SQ_BASE * v;
      ellPts.push([ax.px(xv), ax.py(yv)]);
    }
    if (posColA > 0.01) {
      g.poly(ellPts, {fill: P.green, fillAlpha: 0.1 * posColA, a: intro, st: 0, main: false});
      g.path(ellPts, P.green, 2.4, intro * 0.88 * posColA, true, false, 10);
    }
    if (negColA > 0.01) {
      g.poly(ellPts, {fill: P.coral, fillAlpha: 0.1 * negColA, a: intro, st: 0, main: false});
      g.path(ellPts, P.coral, 2.4, intro * 0.88 * negColA, true, false, 10);
    }

    // Regression axis line through (bShift, 0) following (aScale * u, RHO_BASE * u)
    const lx0 = ax.px(bShift - aScale * 2.15);
    const ly0 = ax.py(-RHO_BASE * 2.15);
    const lx1 = ax.px(bShift + aScale * 2.15);
    const ly1 = ax.py(RHO_BASE * 2.15);
    if (posColA > 0.01) {
      g.line([lx0, ly0, lx1, ly1], P.green, 2.4, intro * 0.82 * posColA, false, false, true, 6);
    }
    if (negColA > 0.01) {
      g.line([lx0, ly0, lx1, ly1], P.coral, 2.4, intro * 0.82 * negColA, false, false, true, 6);
    }

    // 96 live transforming scatter dots (smooth dual-layer color crossfade, zero snap!)
    for (const [u, v] of CLOUD_96) {
      const xv = aScale * u + bShift;
      const yv = RHO_BASE * u + SQ_BASE * v;
      const px = ax.px(xv);
      const py = ax.py(yv);
      if (px < ax.x0 + 4 || px > ax.x1 - 4 || py < ax.y1 + 4 || py > ax.y0 - 4) continue;
      if (posColA > 0.01) {
        g.dot(px, py, 3.8, P.green, intro * 0.9 * posColA, false, 5);
      }
      if (negColA > 0.01) {
        g.dot(px, py, 3.8, P.coral, intro * 0.9 * negColA, false, 5);
      }
    }

    // Curved mirror-flip callout arrow at top of plot during a < 0 reflection
    if (uNeg > 0.04) {
      drawCalloutArc(g, [ax.px(1.55), ax.py(2.25)], [ax.px(-1.55), ax.py(2.25)], {
        bend: -0.26,
        color: P.coral,
        st: 2.6,
        a: uNeg * 0.92,
        t: uNeg,
        arrow: true,
        glow: 10,
      });
    }

    // Clean live regime anchor below plot (y = 804) using phaseSwap across phases!
    const [m1Out, m2In] = phaseSwap(tCelsius);
    const [m2Out, m3In] = phaseSwap(tPosCase);
    const [m3Out, m4In] = phaseSwap(tNegFlip);
    if (tMeters > 0.008 && m1Out > 0.008) {
      safeText(g, 'Meters → Millimeters  ·  Scale Stretch', 575, 804, 21, 'anchor', {
        color: P.gold,
        a: tMeters * m1Out,
        weight: 700,
      });
    }
    if (m2In > 0.008 && m2Out > 0.008) {
      safeText(g, 'Celsius → Fahrenheit  ·  Scale & Shift', 575, 804, 21, 'anchor', {
        color: P.gold,
        a: m2In * m2Out,
        weight: 700,
      });
    }
    if (m3In > 0.008 && m3Out > 0.008) {
      safeText(g, 'Positive Scale  ·  Correlation Unchanged', 575, 804, 21, 'anchor', {
        color: P.green,
        a: m3In * m3Out,
        weight: 700,
      });
    }
    if (m4In > 0.008) {
      safeText(g, 'Negative Scale  ·  Mirror Flip Reverses Sign', 575, 804, 21, 'anchor', {
        color: P.coral,
        a: m4In,
        weight: 700,
      });
    }

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([1066, 134, 1066, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // RIGHT ALGEBRAIC PROOF COLUMN (x in [1095..1865], cx = 1480)
    const rCx = 1480;

    // Row 1 (y = 188): Numerator covariance scaling
    if (tNum > 0.008) {
      g.tex(
        `\\text{Numerator: }\\; \\operatorname{cov}(\\textcolor{${P.gold}}{a}X + b,\\, Y) = \\textcolor{${P.gold}}{a}\\,\\operatorname{cov}(X, Y)`,
        rCx,
        188,
        26,
        'formula',
        {color: P.white, a: clamp(tNum * 1.4), write: tNum, glow: 8},
      );
    }

    // Row 2 (y = 286): Denominator std dev scaling with |a|
    if (tDen > 0.008) {
      g.tex(
        `\\text{Denominator: }\\; \\sigma_{\\textcolor{${P.gold}}{a}X + b} = \\textcolor{${P.purple}}{|a|}\\,\\sigma_X`,
        rCx,
        286,
        27,
        'formula',
        {color: P.white, a: clamp(tDen * 1.4), write: tDen, glow: 8},
      );
      drawVelvetRule(g, 1118, 1844, 336, P.axis, {a: tDen * 0.48, glow: 0});
    }

    // Row 3 (y = 414): Ratio cancellation a / |a|
    if (tRatio > 0.008) {
      g.tex(
        `\\rho(\\textcolor{${P.gold}}{a}X + b,\\, Y) = \\frac{\\textcolor{${P.gold}}{a}\\,\\operatorname{cov}(X, Y)}{\\textcolor{${P.purple}}{|a|}\\,\\sigma_X\\,\\sigma_Y} = \\frac{\\textcolor{${P.gold}}{a}}{\\textcolor{${P.purple}}{|a|}}\\,\\rho(X, Y)`,
        rCx,
        414,
        28,
        'formula',
        {color: P.white, a: clamp(tRatio * 1.4), write: tRatio, glow: 10},
      );
    }

    // Row 4 (y = 532): Positive case a > 0
    if (tPosCase > 0.008) {
      drawPolyStrip(g, 1118, 492, 1844, 576, {
        fill: P.green,
        fillAlpha: 0.11 * tPosCase * mix(1.0, 0.45, uNeg),
        st: 0,
        a: tPosCase,
      });
      drawVelvetRule(g, 1118, 1844, 490, P.green, {a: tPosCase * 0.78, glow: 6});
      g.tex(
        `\\textcolor{${P.green}}{a > 0}: \\quad \\frac{a}{|a|} = +1 \\;\\Longrightarrow\\; \\textcolor{${P.green}}{+\\rho(X, Y)}`,
        rCx,
        534,
        28,
        'formula',
        {color: P.white, a: clamp(tPosCase * 1.4), write: tPosCase, glow: 8},
      );
    }

    // Row 5 (y = 642): Negative case a < 0
    if (tNegRule > 0.008) {
      drawPolyStrip(g, 1118, 602, 1844, 686, {
        fill: P.coral,
        fillAlpha: 0.12 * tNegRule,
        st: 0,
        a: tNegRule,
      });
      drawVelvetRule(g, 1118, 1844, 600, P.coral, {a: tNegRule * 0.84, glow: 8});
      g.tex(
        `\\textcolor{${P.coral}}{a < 0}: \\quad \\frac{a}{|a|} = -1 \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{-\\rho(X, Y)}`,
        rCx,
        644,
        28,
        'formula',
        {color: P.white, a: clamp(tNegRule * 1.4), write: tNegRule, glow: 10},
      );
    }

    // Row 6 (y = 772): Compact unifying law sign(a) rho + universal [-1, +1] bound
    if (tNextFence > 0.008) {
      drawVelvetRule(g, 1118, 1844, 722, P.gold, {a: tNextFence * 0.85, double: true, glow: 8});
      g.tex(
        `\\rho(aX + b,\\, Y) = \\operatorname{sign}(a)\\,\\rho(X, Y) \\quad\\cdot\\quad \\textcolor{${P.gold}}{|\\rho(X, Y)| \\le 1}`,
        rCx,
        776,
        24,
        'formula',
        {color: P.white, a: clamp(tNextFence * 1.4), write: tNextFence, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s43: Proving |rho| <= 1 via Cauchy-Schwarz (Two-Line Variance Non-Negativity)
  // frames=3943 | speechFrames=3904 | maxAnimFinish<=3889
  // --------------------------------------------------------------------------
  s43_cauchy_schwarz_bound: (g, b) => {
    const intro = b.intro(0.5);
    const tRecall = onAt(b, 863, 84); // "Recall X~ and Y~ both have variance 1 and cov = rho[863..1151]"
    const tDiffStart = onAt(b, 1201, 74); // "Start with difference X~ - Y~ whose variance >= 0[1201..1458]"
    const tDiffExpand = onAt(b, 1526, 98); // "Expanding gives 1 + 1 - 2 rho = 2(1 - rho)[1526..1909]"
    const tUpperCeil = onAt(b, 2027, 86); // "Dividing by 2 enforces upper ceiling rho <= +1[2027..2248]"
    const tSumExpand = onAt(b, 2332, 98); // "expand sum's variance var(X~ + Y~) = 2(1 + rho) >= 0[2332..2762]"
    const tLowerFloor = onAt(b, 2862, 86); // "Dividing by 2 enforces lower floor rho >= -1[2862..3080]"
    const tHeroCS = onAt(b, 3190, 96); // "Together they prove |rho| <= 1, Cauchy-Schwarz[3190..3463]"
    const tTherm = onAt(b, 3552, 130); // "Clamped forever inside [-1, +1] universal thermometer[3552..3868]" (settles 3682 <= 3889)

    const [diff1Out, diff2In] = phaseSwap(tDiffExpand);

    // Top Hero Header
    g.tex(
      `\\text{Two-Line Proof: }\\; \\textcolor{${P.gold}}{-1 \\le \\rho(X, Y) \\le +1}`,
      960,
      64,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // =========================================================================
    // LEFT UPPER STAGE (y = 175..495): Geometric Non-Negativity V-Tent Proof!
    // Plots y = 2(1 - rho) and y = 2(1 + rho) over rho in [-1.6, +1.6]
    // Forbidden negative variance zone (var < 0) shaded coral below baseline 0!
    // =========================================================================
    const ax = createAxes2D({
      x0: 140,
      x1: 900,
      y0: 478,
      y1: 170,
      xRange: [-1.6, 1.6],
      yRange: [-1.15, 4.4],
    });
    const yZero = ax.py(0);
    const xZero = ax.px(0);
    const xM1 = ax.px(-1);
    const xP1 = ax.px(1);

    // Forbidden negative-variance abyss below var = 0
    drawPolyStrip(g, ax.x0, yZero, ax.x1, ax.y0, {
      fill: P.coral,
      fillAlpha: 0.14,
      a: intro,
      st: 0,
    });
    g.tex(`\\operatorname{var} < 0 \\;\\; (\\text{Impossible})`, ax.px(0), ax.py(-0.62), 20, 'formula', {
      color: P.coral,
      a: intro * 0.86,
    });

    // Axes: horizontal rho axis at var = 0 + vertical variance axis at rho = 0
    g.line([ax.x0, yZero, ax.x1 + 18, yZero], P.gloss, 2.2, intro * 0.92, true, true);
    g.line([xZero, ax.y0, xZero, ax.y1 - 14], P.axis, 1.6, intro * 0.65, true, false);
    g.tex(`\\textcolor{${P.gold}}{\\rho}`, ax.x1 + 32, yZero, 24, 'formula', {a: intro * 0.92});
    g.tex(`\\text{var}`, xZero + 38, ax.y1 - 4, 20, 'formula', {color: P.gloss, a: intro * 0.85});

    for (const rv of [-1, 0, 1]) {
      const sx = ax.px(rv);
      g.line([sx, yZero - 5, sx, yZero + 6], P.white, 1.8, intro * 0.85);
      if (rv !== 0) {
        g.tex(rv > 0 ? '+1' : '-1', sx, yZero + 25, 21, 'formula', {
          color: rv > 0 ? P.green : P.coral,
          a: intro * 0.92,
        });
      }
    }
    for (const yv of [2, 4]) {
      const sy = ax.py(yv);
      g.line([xZero - 5, sy, xZero + 5, sy], P.axis, 1.5, intro * 0.72);
      g.tex(String(yv), xZero - 18, sy, 19, 'formula', {color: P.gloss, a: intro * 0.78});
    }

    // Valid feasible diamond-tent region where BOTH 2(1-rho) >= 0 and 2(1+rho) >= 0
    if (tLowerFloor > 0.008) {
      g.poly(
        [
          [xM1, yZero],
          [xZero, ax.py(2)],
          [xP1, yZero],
        ],
        {fill: P.green, fillAlpha: 0.16 * tLowerFloor, a: tLowerFloor, st: 0, main: false},
      );
    }

    // Line 1: y = 2(1 - rho) descending to zero at rho = +1
    if (tDiffExpand > 0.008) {
      drawCurve2D(g, ax, (r) => 2 * (1 - r), {
        xMin: -1.15,
        xMax: 1.52,
        color: P.cyan,
        st: 3.6,
        a: tDiffExpand * 0.95,
        t: tDiffExpand,
        glow: 10,
        steps: 64,
      });
      drawGlowDot(g, xP1, yZero, 6.5, P.green, {a: tDiffExpand, glow: 12});
      g.tex(`2(1 - \\rho)`, ax.px(-0.56), ax.py(3.85), 22, 'formula', {
        color: P.cyan,
        a: tDiffExpand,
        glow: 6,
      });
    }

    // Rigid Upper Wall at rho = +1 (starts cleanly at yZero so +1 tick stays 100% clear!)
    if (tUpperCeil > 0.008) {
      const topY = mix(yZero, ax.y1 + 10, ease(tUpperCeil));
      drawPolyStrip(g, xP1, ax.y1 + 10, ax.x1, yZero, {
        fill: P.coral,
        fillAlpha: 0.08 * tUpperCeil,
        a: tUpperCeil,
      });
      g.line([xP1, yZero, xP1, topY], P.green, 3.4, tUpperCeil * 0.96, false, true, false, 12);
    }

    // Line 2: y = 2(1 + rho) rising from zero at rho = -1
    if (tSumExpand > 0.008) {
      drawCurve2D(g, ax, (r) => 2 * (1 + r), {
        xMin: -1.52,
        xMax: 1.15,
        color: P.purple,
        st: 3.6,
        a: tSumExpand * 0.95,
        t: tSumExpand,
        glow: 10,
        steps: 64,
      });
      drawGlowDot(g, xM1, yZero, 6.5, P.coral, {a: tSumExpand, glow: 12});
      g.tex(`2(1 + \\rho)`, ax.px(0.56), ax.py(3.85), 22, 'formula', {
        color: P.purple,
        a: tSumExpand,
        glow: 6,
      });
    }

    // Rigid Lower Wall at rho = -1 (starts cleanly at yZero so -1 tick stays 100% clear!)
    if (tLowerFloor > 0.008) {
      const topY = mix(yZero, ax.y1 + 10, ease(tLowerFloor));
      drawPolyStrip(g, ax.x0, ax.y1 + 10, xM1, yZero, {
        fill: P.coral,
        fillAlpha: 0.08 * tLowerFloor,
        a: tLowerFloor,
      });
      g.line([xM1, yZero, xM1, topY], P.coral, 3.4, tLowerFloor * 0.96, false, true, false, 12);
    }

    // =========================================================================
    // LEFT LOWER STAGE (y = 570..815): Universal Clamped Correlation Thermometer
    // =========================================================================
    const gX0 = 155;
    const gX1 = 885;
    const gY = 696;
    const gMap = (r: number) => mix(gX0, gX1, (r + 1.5) / 3.0);
    const gxM1 = gMap(-1);
    const gx0 = gMap(0);
    const gxP1 = gMap(1);

    safeText(g, 'Universal Correlation Thermometer', 520, 578, 22, 'anchor', {
      color: P.gloss,
      a: intro * clamp(0.45 + 0.55 * tHeroCS),
      weight: 700,
    });

    // Forbidden outer wings left of -1 and right of +1
    drawPolyStrip(g, gX0, gY - 12, gxM1, gY + 12, {fill: P.coral, fillAlpha: 0.16 * tLowerFloor, a: intro});
    drawPolyStrip(g, gxP1, gY - 12, gX1, gY + 12, {fill: P.coral, fillAlpha: 0.16 * tUpperCeil, a: intro});
    // Valid interior [-1, +1] luminous rail
    drawPolyStrip(g, gxM1, gY - 10, gx0, gY + 10, {fill: P.coral, fillAlpha: 0.22, a: intro});
    drawPolyStrip(g, gx0, gY - 10, gxP1, gY + 10, {fill: P.green, fillAlpha: 0.22, a: intro});
    g.line([gX0, gY, gX1, gY], P.axis, 2.2, intro * 0.72);
    g.line([gxM1, gY, gxP1, gY], P.gold, 3.6, intro * 0.92, false, true, false, 10);

    // Rigid clamping endposts at -1 and +1
    g.line([gxM1, gY - 30, gxM1, gY + 30], P.coral, 4.0, intro * clamp(0.4 + 0.6 * tLowerFloor), false, true, false, 10);
    g.line([gxP1, gY - 30, gxP1, gY + 30], P.green, 4.0, intro * clamp(0.4 + 0.6 * tUpperCeil), false, true, false, 10);
    g.line([gx0, gY - 14, gx0, gY + 14], P.white, 2.0, intro * 0.85);

    g.tex(`-1`, gxM1, gY + 50, 24, 'formula', {color: P.coral, a: intro});
    g.tex(`0`, gx0, gY + 50, 24, 'formula', {color: P.white, a: intro});
    g.tex(`+1`, gxP1, gY + 50, 24, 'formula', {color: P.green, a: intro});

    // Smooth needle gliding inside [-1, +1] and settling cleanly at +0.62 by f = 3682 <= 3889
    const uTh = ease(tTherm);
    const needleRho =
      0.0 +
      0.92 * ease(tUpperCeil) -
      1.84 * ease(tLowerFloor) +
      1.54 * uTh;
    const nx = gMap(Math.max(-1, Math.min(1, needleRho)));
    g.poly(
      [
        [nx, gY - 14],
        [nx - 11, gY - 32],
        [nx + 11, gY - 32],
      ],
      {fill: P.gold, fillAlpha: 0.95, a: intro, st: 0, glow: 10},
    );
    drawGlowDot(g, nx, gY, 7, P.gold, {a: intro, glow: 14});
    g.tex(`\\rho = ${fmtSigned(needleRho, 2)}`, nx, gY - 54, 22, 'formula', {
      color: P.gold,
      a: intro * 0.95,
      glow: 8,
    });

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([960, 134, 960, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // RIGHT COLUMN (x in [992..1865], cx = 1428): Clean Two-Line Algebraic Proof
    // =========================================================================
    const rCx = 1428;

    // Recall standardized moments (y = 176)
    if (tRecall > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.cyan}}{\\tilde{X}}) = \\operatorname{var}(\\textcolor{${P.gold}}{\\tilde{Y}}) = 1, \\qquad \\operatorname{cov}(\\tilde{X}, \\tilde{Y}) = \\textcolor{${P.gold}}{\\rho}`,
        rCx,
        176,
        24,
        'formula',
        {color: P.white, a: clamp(tRecall * 1.4), write: tRecall, glow: 8},
      );
      drawVelvetRule(g, 1015, 1842, 220, P.axis, {a: tRecall * 0.45, glow: 0});
    }

    // LINE 1 (y = 278 & y = 354): Difference var(X~ - Y~) >= 0 => rho <= +1
    if (tDiffStart > 0.008 && diff1Out > 0.008) {
      g.tex(
        `0 \\le \\operatorname{var}(\\textcolor{${P.cyan}}{\\tilde{X}} - \\textcolor{${P.gold}}{\\tilde{Y}})`,
        rCx,
        278,
        30,
        'formula',
        {color: P.white, a: clamp(tDiffStart * 1.4) * diff1Out, write: tDiffStart, glow: 8},
      );
    }
    if (diff2In > 0.008) {
      g.tex(
        `0 \\le \\operatorname{var}(\\tilde{X} - \\tilde{Y}) = 1 + 1 - 2\\rho = \\textcolor{${P.cyan}}{2(1 - \\rho)}`,
        rCx,
        278,
        27,
        'formula',
        {color: P.white, a: diff2In, glow: 8},
      );
    }
    if (tUpperCeil > 0.008) {
      g.tex(
        `\\Longrightarrow \\quad \\textcolor{${P.green}}{\\rho \\le +1} \\qquad (\\text{Upper Ceiling})`,
        rCx,
        352,
        27,
        'formula',
        {color: P.white, a: clamp(tUpperCeil * 1.4), write: tUpperCeil, glow: 10},
      );
      drawVelvetRule(g, 1015, 1842, 400, P.axis, {a: tUpperCeil * 0.45, glow: 0});
    }

    // LINE 2 (y = 458 & y = 532): Sum var(X~ + Y~) >= 0 => rho >= -1
    if (tSumExpand > 0.008) {
      g.tex(
        `0 \\le \\operatorname{var}(\\tilde{X} + \\tilde{Y}) = 1 + 1 + 2\\rho = \\textcolor{${P.purple}}{2(1 + \\rho)}`,
        rCx,
        458,
        27,
        'formula',
        {color: P.white, a: clamp(tSumExpand * 1.4), write: tSumExpand, glow: 8},
      );
    }
    if (tLowerFloor > 0.008) {
      g.tex(
        `\\Longrightarrow \\quad \\textcolor{${P.coral}}{\\rho \\ge -1} \\qquad (\\text{Lower Floor})`,
        rCx,
        532,
        27,
        'formula',
        {color: P.white, a: clamp(tLowerFloor * 1.4), write: tLowerFloor, glow: 10},
      );
    }

    // HERO BOUND & CAUCHY-SCHWARZ BAND (y = 602..736)
    if (tHeroCS > 0.008) {
      drawPolyStrip(g, 1012, 602, 1846, 736, {
        fill: P.gold,
        fillAlpha: 0.13 * tHeroCS,
        st: 0,
        a: tHeroCS,
      });
      drawVelvetRule(g, 1012, 1846, 600, P.gold, {a: tHeroCS * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1012, 1846, 738, P.gold, {a: tHeroCS * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.gold}}{-1 \\le \\rho(X, Y) \\le +1} \\qquad\\Longleftrightarrow\\qquad \\textcolor{${P.gold}}{|\\rho| \\le 1}`,
        rCx,
        668,
        32,
        'formula',
        {color: P.white, a: clamp(tHeroCS * 1.4), write: tHeroCS, glow: 14},
      );
      g.tex(
        `\\text{Cauchy-Schwarz: }\\; \\bigl(\\mathbb{E}[\\tilde{X}\\tilde{Y}]\\bigr)^2 \\le \\mathbb{E}[\\tilde{X}^2]\\,\\mathbb{E}[\\tilde{Y}^2] = 1`,
        rCx,
        796,
        23,
        'formula',
        {color: P.lightCyan, a: tHeroCS * 0.95, glow: 6},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s44: Reading the Full Correlation Spectrum From -1 to +1
  // frames=3287 | speechFrames=3248 | maxAnimFinish<=3233
  // --------------------------------------------------------------------------
  s44_spectrum_of_rho: (g, b) => {
    const intro = b.intro(0.5);
    const tZeroNote = onAt(b, 623, 76); // "When X and Y are independent, cov vanishes, rho = 0[623..940]"
    const tSweepP5 = onAt(b, 1009, 175); // "Sweep rightward through +0.5[1009..1221]"
    const tSweepP8 = onAt(b, 1225, 135); // "and +0.8[1236..1290]"
    const tSweepP9 = onAt(b, 1622, 155); // "Values close to +1[1622..1692]"
    const tSweepM5 = onAt(b, 1958, 185); // "swing left through -0.5[1958..2151]"
    const tSweepM8 = onAt(b, 2160, 145); // "and -0.8[2164..2224]"
    const tTight = onAt(b, 2656, 96); // "rho measures tightness around a line, never steepness[2656..2888]"
    const tEndLock = onAt(b, 2975, 175); // "push dial to rigid endpoints where |rho| hits 1[2975..3217]" (settles 3150 <= 3233)

    // Exact smooth C^1 piecewise trajectory for liveRho in [-1, +1]
    const liveRho = clamp(
      0.5 +
        0.25 * ease(tSweepP5) + // 0.0 -> +0.50
        0.15 * ease(tSweepP8) + // +0.50 -> +0.80
        0.07 * ease(tSweepP9) - // +0.80 -> +0.94
        0.72 * ease(tSweepM5) - // +0.94 -> -0.50
        0.15 * ease(tSweepM8) - // -0.50 -> -0.80
        0.10 * ease(tEndLock), // -0.80 -> -1.00 exact!
    ) * 2 - 1;
    const sqLive = Math.sqrt(Math.max(0, 1 - liveRho * liveRho));

    // Smooth 3-way color weights (zero ternary snaps!)
    const wPos = clamp(liveRho / 0.55);
    const wNeg = clamp(-liveRho / 0.55);
    const wZero = clamp(1 - Math.abs(liveRho) / 0.55);

    // Top Hero Header
    g.tex(
      `\\text{The Correlation Spectrum: }\\; \\textcolor{${P.coral}}{-1} \\;\\longleftrightarrow\\; \\textcolor{${P.cyan}}{0} \\;\\longleftrightarrow\\; \\textcolor{${P.green}}{+1}`,
      960,
      62,
      35,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // =========================================================================
    // LEFT HERO LIVE 1:1 SCATTER THEATER (cx = 530, cy = 398, side = 496px)
    // =========================================================================
    const ax = createAxes2D({
      x0: 282,
      x1: 778,
      y0: 646,
      y1: 150,
      xRange: [-3.0, 3.0],
      yRange: [-3.0, 3.0],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);

    // Subtle 1.5-sigma unit circle reference
    g.path(covEllipsePoints(ax, 0, 0, 1, 1, 0, 1.5), P.axis, 1.2, intro * 0.34, false, true, 0);

    // Centered axes
    g.line([ax.x0, oy, ax.x1 + 14, oy], P.gloss, 2.0, intro * 0.85, true, true);
    g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.0, intro * 0.85, true, true);
    g.tex(`\\textcolor{${P.cyan}}{\\tilde{X}}`, ax.x1 + 28, oy, 23, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{\\tilde{Y}}`, ox, ax.y1 - 28, 23, 'formula', {a: intro * 0.9});

    // Live best-fit diagonal line y = rho * x (fades in smoothly with |rho|)
    const lineVis = clamp(Math.abs(liveRho) / 0.25);
    if (lineVis > 0.01) {
      const lx0 = ax.px(-2.55);
      const ly0 = ax.py(-2.55 * liveRho);
      const lx1 = ax.px(2.55);
      const ly1 = ax.py(2.55 * liveRho);
      if (wPos > 0.01) {
        g.line([lx0, ly0, lx1, ly1], P.green, 2.8, intro * lineVis * wPos * 0.92, false, true, false, 10);
      }
      if (wNeg > 0.01) {
        g.line([lx0, ly0, lx1, ly1], P.coral, 2.8, intro * lineVis * wNeg * 0.92, false, true, false, 10);
      }
    }

    // Live 1.5-sigma covariance ellipse (disappears smoothly onto line as |rho| -> 1)
    if (sqLive > 0.04) {
      const ellPts = covEllipsePoints(ax, 0, 0, 1, 1, liveRho, 1.5);
      if (wZero > 0.01) {
        g.poly(ellPts, {fill: P.cyan, fillAlpha: 0.07 * wZero, a: intro, st: 0, main: false});
        g.path(ellPts, P.cyan, 2.1, intro * 0.78 * wZero, true, false, 6);
      }
      if (wPos > 0.01) {
        g.poly(ellPts, {fill: P.green, fillAlpha: 0.09 * wPos, a: intro, st: 0, main: false});
        g.path(ellPts, P.green, 2.2, intro * 0.85 * wPos, true, false, 8);
      }
      if (wNeg > 0.01) {
        g.poly(ellPts, {fill: P.coral, fillAlpha: 0.09 * wNeg, a: intro, st: 0, main: false});
        g.path(ellPts, P.coral, 2.2, intro * 0.85 * wNeg, true, false, 8);
      }
    }

    // 128 empirically whitened scatter dots morphing live with liveRho!
    for (const [u, v] of CLOUD_128) {
      const yv = liveRho * u + sqLive * v;
      const px = ax.px(u);
      const py = ax.py(yv);
      if (px < ax.x0 || px > ax.x1 || py < ax.y1 || py > ax.y0) continue;
      if (wZero > 0.01) g.dot(px, py, 3.6, P.cyan, intro * 0.88 * wZero, false, 4);
      if (wPos > 0.01) g.dot(px, py, 3.7, P.green, intro * 0.92 * wPos, false, 6);
      if (wNeg > 0.01) g.dot(px, py, 3.7, P.coral, intro * 0.92 * wNeg, false, 6);
    }

    // =========================================================================
    // LOWER-LEFT RADIANT CORRELATION DIAL (x in [120..940], y = 766)
    // =========================================================================
    const dX0 = 135;
    const dX1 = 925;
    const dY = 768;
    const dMap = (r: number) => mix(dX0, dX1, (r + 1) * 0.5);

    // Smooth dual-tone rail from -1 (coral) through 0 (cyan) to +1 (green)
    drawPolyStrip(g, dX0, dY - 6, dMap(0), dY + 6, {fill: P.coral, fillAlpha: 0.28, a: intro});
    drawPolyStrip(g, dMap(0), dY - 6, dX1, dY + 6, {fill: P.green, fillAlpha: 0.28, a: intro});
    g.line([dX0, dY, dX1, dY], P.gloss, 2.4, intro * 0.92);

    const dialTicks: readonly [number, string, string][] = [
      [-1.0, '-1', P.coral],
      [-0.8, '-0.8', P.coral],
      [-0.5, '-0.5', P.gloss],
      [0.0, '0', P.cyan],
      [0.5, '+0.5', P.gloss],
      [0.8, '+0.8', P.green],
      [1.0, '+1', P.green],
    ];
    for (const [rv, lbl, col] of dialTicks) {
      const sx = dMap(rv);
      const isEnd = Math.abs(rv) === 1 || rv === 0;
      g.line([sx, dY - (isEnd ? 14 : 9), sx, dY + (isEnd ? 14 : 9)], col, isEnd ? 2.4 : 1.6, intro * 0.9);
      g.tex(lbl, sx, dY + 34, isEnd ? 22 : 19, 'formula', {color: col, a: intro * 0.92});
    }

    // Sliding glowing dial pointer & live readout cleanly above dial (y = 702)
    const pX = dMap(liveRho);
    const rhoLabel = fmtSigned(liveRho, 2);
    g.poly(
      [
        [pX, dY - 10],
        [pX - 10, dY - 26],
        [pX + 10, dY - 26],
      ],
      {fill: P.gold, fillAlpha: 0.96, a: intro, st: 0, glow: 10},
    );
    drawGlowDot(g, pX, dY, 7, P.gold, {a: intro, glow: 14});

    if (wZero > 0.01) {
      g.tex(`\\rho = \\textcolor{${P.cyan}}{${rhoLabel}}`, 530, 700, 32, 'formula', {
        color: P.white,
        a: intro * wZero,
        glow: 10,
      });
    }
    if (wPos > 0.01) {
      g.tex(`\\rho = \\textcolor{${P.green}}{${rhoLabel}}`, 530, 700, 32, 'formula', {
        color: P.white,
        a: intro * wPos,
        glow: 12,
      });
    }
    if (wNeg > 0.01) {
      g.tex(`\\rho = \\textcolor{${P.coral}}{${rhoLabel}}`, 530, 700, 32, 'formula', {
        color: P.white,
        a: intro * wNeg,
        glow: 12,
      });
    }

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([982, 134, 982, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // RIGHT UPPER PANEL (y = 148..425): Exact 5-Landmark Correlation Gallery
    // (rho = -1, -0.7, 0, +0.7, +1) — smooth proximity glow as dial passes!
    // =========================================================================
    safeText(g, 'Five Landmark Regimes', 1428, 152, 23, 'anchor', {
      color: P.gold,
      a: intro * 0.94,
      weight: 700,
    });
    const landmarks: readonly [number, string, string][] = [
      [-1.0, '-1', P.coral],
      [-0.7, '-0.7', P.coral],
      [0.0, '0', P.cyan],
      [0.7, '+0.7', P.green],
      [1.0, '+1', P.green],
    ];
    for (let i = 0; i < landmarks.length; i++) {
      const [rv, lbl, col] = landmarks[i];
      const mx = 1094 + i * 167;
      const my = 274;
      const prox = Math.exp(-Math.pow((liveRho - rv) / 0.24, 2));
      const endBoost = Math.abs(rv) === 1 ? ease(tEndLock) * 0.95 : 0;
      const actGlow = Math.max(prox, endBoost);
      drawMiniScatter(g, mx, my, 58, rv, col, {a: intro * 0.92, activeGlow: actGlow});
      g.tex(lbl, mx, my + 84, 22, 'formula', {
        color: col,
        a: intro * (0.72 + 0.28 * actGlow),
        glow: actGlow * 10,
      });
    }

    drawVelvetRule(g, 1020, 1838, 412, P.axis, {a: intro * 0.5, glow: 0});

    // =========================================================================
    // RIGHT LOWER PANEL (y = 448..835): Regime Narrative -> Tightness vs. Slope!
    // =========================================================================
    const [regOut, tightIn] = phaseSwap(tTight);

    // Pre-Tightness live regime insight (clean phaseSwap between 0 -> + -> -)
    if (regOut > 0.008) {
      const [zOut, pIn] = phaseSwap(tSweepP5);
      const [pOut, nIn] = phaseSwap(tSweepM5);
      if (tZeroNote > 0.008 && zOut > 0.008) {
        safeText(g, 'Independent Variables  ·  Zero Trend', 1428, 520, 24, 'anchor', {
          color: P.cyan,
          a: tZeroNote * zOut * regOut,
          weight: 700,
        });
        g.tex(`X \\perp Y \\;\\Longrightarrow\\; \\operatorname{cov}(X, Y) = 0 \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{\\rho = 0}`, 1428, 608, 28, 'formula', {
          color: P.white,
          a: tZeroNote * zOut * regOut,
          glow: 8,
        });
      }
      if (pIn > 0.008 && pOut > 0.008) {
        safeText(g, 'Positive Alignment  ·  Upward Band', 1428, 520, 24, 'anchor', {
          color: P.green,
          a: pIn * pOut * regOut,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.green}}{\\rho \\to +1}: \\quad \\text{larger } X \\;\\text{tracks larger } Y`, 1428, 608, 28, 'formula', {
          color: P.white,
          a: pIn * pOut * regOut,
          glow: 8,
        });
      }
      if (nIn > 0.008) {
        safeText(g, 'Negative Alignment  ·  Downward Band', 1428, 520, 24, 'anchor', {
          color: P.coral,
          a: nIn * regOut,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.coral}}{\\rho \\to -1}: \\quad \\text{larger } X \\;\\text{predicts smaller } Y`, 1428, 608, 28, 'formula', {
          color: P.white,
          a: nIn * regOut,
          glow: 8,
        });
      }
    }

    // SEG 09 Climax: Tightness Around a Line — NEVER Steepness of Slope!
    if (tightIn > 0.008) {
      safeText(g, 'Tightness Around a Line  ·  Not Slope', 1428, 456, 24, 'anchor', {
        color: P.gold,
        a: tightIn,
        weight: 700,
      });

      // Gentle slope +0.35 -> exact rho = +1!
      drawMiniScatter(g, 1225, 600, 88, 1.0, P.green, {a: tightIn, activeGlow: 0.7, slopeScale: 0.35});
      g.tex(`\\text{Gentle Slope} \\;\\Rightarrow\\; \\textcolor{${P.green}}{\\rho = +1}`, 1225, 732, 23, 'formula', {
        color: P.white,
        a: tightIn,
        glow: 8,
      });

      // Steep slope +2.2 -> STILL exact rho = +1!
      drawMiniScatter(g, 1630, 600, 88, 1.0, P.green, {a: tightIn, activeGlow: 0.7, slopeScale: 2.15});
      g.tex(`\\text{Steep Slope} \\;\\Rightarrow\\; \\textcolor{${P.green}}{\\rho = +1}`, 1630, 732, 23, 'formula', {
        color: P.white,
        a: tightIn,
        glow: 8,
      });

      // Equality connector between both slopes
      g.tex(`=`, 1428, 600, 34, 'formula', {color: P.gold, a: tightIn * 0.92, glow: 10});

      if (tEndLock > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{|\\rho| = 1}: \\quad \\text{Zero Scatter Off the Line}`,
          1428,
          810,
          25,
          'formula',
          {color: P.white, a: tEndLock, glow: 10},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s45: Extreme Case |rho| = 1 — Zero-Residual Straight Line Proof
  // frames=4085 | speechFrames=4046 | maxAnimFinish<=4031
  // --------------------------------------------------------------------------
  s45_perfect_linear_alignment: (g, b) => {
    const intro = b.intro(0.5);
    const tComplete = onAt(b, 473, 76); // "complete linear correlation[473..566]"
    const tResidDef = onAt(b, 1144, 88); // "variance of residual Y~ - rho X~[1144..1343]"
    const tExpand = onAt(b, 1433, 96); // "1 - 2 rho^2 + rho^2 = 1 - rho^2[1433..1781]"
    const tCollapse = onAt(b, 1876, 210); // "|rho| = 1 => residual variance 1 - rho^2 drops to 0[1876..2220]"
    const tZeroProb = onAt(b, 2353, 94); // "zero mean zero variance = 0 w.p. 1 => Y~ = rho X~[2353..2716]"
    const tUnpack = onAt(b, 2794, 96); // "Unpacking standardization yields Y - E[Y] = c (X - E[X])[2794..3224]"
    const tSlope = onAt(b, 3313, 96); // "slope c = rho sigma_Y / sigma_X[3313..3655]"
    const tNegGhost = onAt(b, 3593, 96); // "and negative for minus one[3593..3655]" (settles 3689 <= 4031)

    const colU = ease(tCollapse);
    const liveRho = mix(0.74, 1.0, colU);
    const sqRes = Math.sqrt(Math.max(0, 1 - liveRho * liveRho));
    const resVar = Math.max(0, 1 - liveRho * liveRho);

    const [axStdOut, axRawIn] = phaseSwap(tUnpack);
    const [dotCyanA, dotGreenA] = crossfade(colU);

    // Top Hero Header
    g.tex(
      `\\text{Extreme Case }\\; \\textcolor{${P.gold}}{|\\rho| = 1}\\text{: Exact Linear Alignment}`,
      960,
      64,
      36,
      'formula',
      {color: P.white, a: intro * clamp(0.6 + 0.4 * tComplete), glow: 10},
    );

    // =========================================================================
    // LEFT STAGE (x in [120..990], y in [215..770]): Residual Collapse to Exact Line
    // =========================================================================
    const ax = createAxes2D({
      x0: 245,
      x1: 865,
      y0: 766,
      y1: 222,
      xRange: [-3.1, 3.1],
      yRange: [-2.8, 2.8],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);

    // Live Telemetry Readout cleanly above plot (y = 148): neutral rho before tExpand, then residual variance strictly on tExpand (f=1433)
    const [preExpOut, postExpIn] = phaseSwap(tExpand);
    const rvStr = resVar.toFixed(2);
    if (intro > 0.008 && preExpOut > 0.008) {
      g.tex(`\\rho = \\textcolor{${P.lightCyan}}{${fmtSigned(liveRho, 2)}}`, 555, 148, 26, 'formula', {
        color: P.white,
        a: intro * preExpOut,
        glow: 8,
      });
    }
    if (postExpIn > 0.008) {
      if (dotCyanA > 0.01) {
        g.tex(`\\operatorname{var}(\\tilde{Y} - \\rho\\tilde{X}) = 1 - \\rho^2 = \\textcolor{${P.coral}}{${rvStr}}`, 555, 148, 26, 'formula', {
          color: P.white,
          a: postExpIn * dotCyanA,
          glow: 8,
        });
      }
      if (dotGreenA > 0.01) {
        g.tex(`\\operatorname{var}(\\tilde{Y} - \\rho\\tilde{X}) = 1 - \\rho^2 = \\textcolor{${P.green}}{${rvStr}}`, 555, 148, 26, 'formula', {
          color: P.white,
          a: postExpIn * dotGreenA,
          glow: 12,
        });
      }
    }

    // Centered axes
    g.line([ax.x0, oy, ax.x1 + 18, oy], P.gloss, 2.1, intro * 0.88, true, true);
    g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.1, intro * 0.88, true, true);

    if (intro > 0.008 && axStdOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\tilde{X}}`, ax.x1 + 32, oy, 24, 'formula', {a: intro * axStdOut});
      g.tex(`\\textcolor{${P.gold}}{\\tilde{Y}}`, ox + 28, ax.y1 - 6, 24, 'formula', {a: intro * axStdOut});
    }
    if (axRawIn > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{X - \\mathbb{E}[X]}`, ax.x1 - 36, oy + 32, 22, 'formula', {a: axRawIn});
      g.tex(`\\textcolor{${P.gold}}{Y - \\mathbb{E}[Y]}`, ox + 84, ax.y1 - 6, 22, 'formula', {a: axRawIn});
    }

    // Opposite-sign extreme line c < 0 (rho = -1) fades in cleanly at SEG 09
    if (tNegGhost > 0.008) {
      g.line(
        [ax.px(-2.45), ax.py(2.45), ax.px(2.45), ax.py(-2.45)],
        P.coral,
        2.6,
        tNegGhost * 0.78,
        false,
        false,
        true,
        8,
      );
      g.tex(`\\textcolor{${P.coral}}{\\rho = -1\\; (c < 0)}`, ax.px(-2.12), ax.py(1.06), 21, 'formula', {
        a: tNegGhost * 0.94,
        glow: 6,
      });
    }

    // Exact regression line y = rho * x (morphs smoothly into radiant emerald line at rho = +1)
    const xLine = 2.55;
    const lx0 = ax.px(-xLine);
    const ly0 = ax.py(-xLine * liveRho);
    const lx1 = ax.px(xLine);
    const ly1 = ax.py(xLine * liveRho);
    if (dotCyanA > 0.01) {
      g.line([lx0, ly0, lx1, ly1], P.gold, 3.0, intro * 0.9 * dotCyanA, false, true, false, 8);
    }
    if (dotGreenA > 0.01) {
      g.line([lx0, ly0, lx1, ly1], P.green, 3.8, intro * 0.98 * dotGreenA, false, true, false, 14);
      g.tex(`\\textcolor{${P.green}}{\\rho = +1\\; (c > 0)}`, ax.px(2.52), ax.py(0.92), 21, 'formula', {
        a: dotGreenA * tSlope,
        glow: 8,
      });
    }

    // Explicit vertical coral residual error bars shrinking smoothly to ZERO!
    const barAlpha = intro * clamp(0.45 + 0.55 * tResidDef) * (1 - colU);
    if (barAlpha > 0.01 && sqRes > 0.01) {
      for (let i = 0; i < CLOUD_64.length; i++) {
        const [u, v] = CLOUD_64[i];
        if (Math.abs(u) > 2.45) continue;
        const yDot = liveRho * u + sqRes * v;
        const yOnLine = liveRho * u;
        if (Math.abs(yDot) > 2.65) continue;
        g.line([ax.px(u), ax.py(yOnLine), ax.px(u), ax.py(yDot)], P.coral, 1.8, barAlpha * 0.82, false, false, false, 4);
      }
    }

    // Highlighted single residual callout cleanly in open upper-left sky (ZERO line crossing!)
    const residTagA = tResidDef * offAt(b, 1850, 42);
    if (residTagA > 0.01) {
      const [u0, v0] = [-0.88, 2.02];
      const yLine0 = liveRho * u0;
      const yDot0 = yLine0 + sqRes * v0;
      g.line([ax.px(u0), ax.py(yLine0), ax.px(u0), ax.py(yDot0)], P.coral, 3.4, residTagA, false, true, false, 10);
      drawGlowDot(g, ax.px(u0), ax.py(yDot0), 6, P.coral, {a: residTagA, glow: 12});
      const lblX = ax.px(-2.15);
      const lblY = ax.py(1.62);
      drawCalloutArc(g, [lblX + 54, lblY], [ax.px(u0) - 8, ax.py((yLine0 + yDot0) * 0.52)], {
        bend: -0.22,
        color: P.coral,
        st: 2.0,
        a: residTagA * 0.9,
        t: residTagA,
        arrow: true,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.coral}}{\\tilde{Y} - \\rho\\tilde{X}}`, lblX, lblY, 22, 'formula', {
        a: residTagA,
        glow: 8,
      });
    }

    // 64 scatter dots collapsing onto exact line with zero perpendicular scatter
    for (const [u, v] of CLOUD_64) {
      if (Math.abs(u) > 2.45) continue;
      const yv = liveRho * u + sqRes * v;
      if (Math.abs(yv) > 2.65) continue;
      const px = ax.px(u);
      const py = ax.py(yv);
      if (dotCyanA > 0.01) g.dot(px, py, 3.8, P.lightCyan, intro * 0.9 * dotCyanA, false, 4);
      if (dotGreenA > 0.01) g.dot(px, py, 4.1, P.green, intro * 0.96 * dotGreenA, false, 8);
    }

    // Exact deterministic recovery probe: knowing y0 recovers unique x0 with zero error!
    if (tZeroProb > 0.008) {
      const pVal = 1.55;
      const pxP = ax.px(pVal);
      const pyP = ax.py(pVal);
      const probeU = ease(tZeroProb);
      g.line([ox, pyP, mix(ox, pxP, probeU), pyP], P.gold, 2.2, probeU * 0.9, false, false, true, 6);
      g.line([pxP, pyP, pxP, mix(pyP, oy, probeU)], P.gold, 2.2, probeU * 0.9, false, false, true, 6);
      drawRing(g, pxP, pyP, 12, P.gold, {st: 2.5, a: probeU, glow: 12});
      drawGlowDot(g, pxP, pyP, 5, P.white, {a: probeU, glow: 10});
      g.tex(`y_0`, ox - 28, pyP, 22, 'formula', {color: P.gold, a: probeU});
      g.tex(`x_0`, pxP, oy + 26, 22, 'formula', {color: P.cyan, a: probeU});
    }

    // Stage bottom caption (y = 816)
    safeText(g, 'Zero Perpendicular Scatter · Exact Alignment', 555, 816, 21, 'anchor', {
      color: P.gloss,
      a: colU * 0.94,
      weight: 700,
    });

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([974, 134, 974, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // RIGHT ONE-STEP ALGEBRAIC PROOF COLUMN (x in [1005..1865], cx = 1435)
    // =========================================================================
    const rCx = 1435;

    // Step 1 (y = 186): Define residual variance
    if (tResidDef > 0.008) {
      g.tex(
        `\\operatorname{var}\\!\\left(\\textcolor{${P.gold}}{\\tilde{Y}} - \\rho\\,\\textcolor{${P.cyan}}{\\tilde{X}}\\right)`,
        rCx,
        186,
        30,
        'formula',
        {color: P.white, a: clamp(tResidDef * 1.4), write: tResidDef, glow: 8},
      );
    }

    // Step 2 (y = 266 & y = 342): Expand to 1 - 2 rho^2 + rho^2 = 1 - rho^2
    if (tExpand > 0.008) {
      g.tex(
        `= \\operatorname{var}(\\tilde{Y}) - 2\\rho\\operatorname{cov}(\\tilde{X}, \\tilde{Y}) + \\rho^2\\operatorname{var}(\\tilde{X})`,
        rCx,
        268,
        24,
        'formula',
        {color: P.gloss, a: clamp(tExpand * 1.4), write: tExpand, glow: 4},
      );
      g.tex(
        `= 1 - 2\\rho^2 + \\rho^2 = \\textcolor{${P.gold}}{1 - \\rho^2}`,
        rCx,
        344,
        30,
        'formula',
        {color: P.white, a: clamp(tExpand * 1.4), write: tExpand, glow: 10},
      );
      drawVelvetRule(g, 1020, 1848, 392, P.axis, {a: tExpand * 0.48, glow: 0});
    }

    // Step 3 (y = 446): Collapse to exact 0 at |rho| = 1
    if (tCollapse > 0.008) {
      const tStep3 = clamp(tCollapse * 1.8);
      g.tex(
        `\\textcolor{${P.gold}}{|\\rho| = 1} \\;\\Longrightarrow\\; \\operatorname{var}(\\tilde{Y} - \\rho\\tilde{X}) = \\textcolor{${P.green}}{0}`,
        rCx,
        446,
        28,
        'formula',
        {color: P.white, a: clamp(tStep3 * 1.4), write: tStep3, glow: 10},
      );
    }

    // Step 4 (y = 532): Uniform P(...) notation — exact probability 1 lock!
    if (tZeroProb > 0.008) {
      g.tex(
        `P\\!\\left(\\textcolor{${P.gold}}{\\tilde{Y}} = \\rho\\,\\textcolor{${P.cyan}}{\\tilde{X}}\\right) = \\textcolor{${P.green}}{1}`,
        rCx,
        532,
        30,
        'formula',
        {color: P.white, a: clamp(tZeroProb * 1.4), write: tZeroProb, glow: 10},
      );
    }

    // Step 5 (y = 602..728): Hero Unpacked Exact Straight Line Band
    if (tUnpack > 0.008) {
      drawPolyStrip(g, 1020, 602, 1848, 728, {
        fill: P.green,
        fillAlpha: 0.12 * tUnpack,
        st: 0,
        a: tUnpack,
      });
      drawVelvetRule(g, 1020, 1848, 600, P.green, {a: tUnpack * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1020, 1848, 730, P.green, {a: tUnpack * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.gold}}{Y - \\mathbb{E}[Y]} = \\textcolor{${P.green}}{c}\\,\\bigl(\\textcolor{${P.cyan}}{X - \\mathbb{E}[X]}\\bigr)`,
        rCx,
        665,
        34,
        'formula',
        {color: P.white, a: clamp(tUnpack * 1.4), write: tUnpack, glow: 14},
      );
    }

    // Step 6 (y = 790): Slope formula c = rho sigma_Y / sigma_X
    if (tSlope > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{c} = \\rho\\,\\frac{\\sigma_Y}{\\sigma_X} \\qquad \\bigl(\\textcolor{${P.green}}{c > 0\\text{ at }+1},\\;\\; \\textcolor{${P.coral}}{c < 0\\text{ at }-1}\\bigr)`,
        rCx,
        790,
        24,
        'formula',
        {color: P.white, a: clamp(tSlope * 1.4), write: tSlope, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s46: Geometry of Correlated Sums — Exact 1:1 Euclidean Law of Cosines Triangle
  // frames=4499 | speechFrames=4460 | maxAnimFinish<=4445
  // --------------------------------------------------------------------------
  s46_portfolio_correlated_variance: (g, b) => {
    const intro = b.intro(0.5);
    const tSumLaw = onAt(b, 630, 88); // "var(X+Y) = sigma_X^2 + sigma_Y^2 + 2 cov[630..907]"
    const tSubCov = onAt(b, 979, 84); // "Substitute cov = rho sigma_X sigma_Y[979..1218]"
    const tCosLaw = onAt(b, 1320, 96); // "sigma_{X+Y}^2 = sigma_X^2 + sigma_Y^2 + 2 rho sigma_X sigma_Y[1320..1792]"
    const tEuclid = onAt(b, 1952, 96); // "Euclid's Law of Cosines ... vectors sigma_X, sigma_Y[1952..2209]"
    const tCosTheta = onAt(b, 2299, 92); // "rho plays exact geometric role of cos theta[2299..2500]"
    const tReg1 = onAt(b, 3078, 135); // "At rho = +1 aligned vectors add to sigma_X + sigma_Y[3078..3446]"
    const tReg2 = onAt(b, 3509, 135); // "At rho = 0 perpendicular vectors recover Pythagoras[3509..3912]"
    const tReg3 = onAt(b, 3960, 145); // "At rho = -1 opposing vectors cancel to |sigma_X - sigma_Y|[3960..4427]" (settles 4105 <= 4445)

    // Exact 1:1 Euclidean Vector Geometry:
    //   ||u|| = sigma_X = 248 px,  ||v|| = sigma_Y = 172 px
    //   theta in [0, pi],  rho = cos(theta)
    //   u = (L_X, 0),  v = (L_Y cos theta, L_Y sin theta),  w = u + v
    //   ||w||^2 = L_X^2 + L_Y^2 + 2 L_X L_Y cos(theta) = sigma_{X+Y}^2 EXACT!
    const THETA_INIT = (56 * Math.PI) / 180; // ~0.977 rad (rho ~ +0.56)
    const u1 = ease(tReg1); // 56 deg -> 0 deg (rho = +1)
    const u2 = ease(tReg2); // 0 deg -> 90 deg (rho = 0)
    const u3 = ease(tReg3); // 90 deg -> 180 deg (rho = -1)

    const theta =
      THETA_INIT * (1 - u1) +
      (Math.PI * 0.5) * u2 +
      (Math.PI * 0.5) * u3;
    const rho = Math.cos(theta);
    const sinT = Math.sin(theta);

    const LX = 276;
    const LY = 162;
    const OX = 408;
    const OY = 562;

    // Head-to-tail triangle vertices O -> A -> B, plus parallel reference V0 from O to visualize angle theta!
    const AX = OX + LX; // 684
    const AY = OY; // 562
    const BX = AX + LY * rho;
    const BY = AY - LY * sinT;
    const V0X = OX + LY * rho;
    const V0Y = OY - LY * sinT;
    const resLenPx = Math.hypot(BX - OX, BY - OY);
    const resRatio = resLenPx / LX;

    const [hCosOut, hCosIn] = phaseSwap(tCosTheta);

    // Top Hero Header (neutral until tCosTheta reveals rho = cos(theta) at f=2299)
    if (intro > 0.008 && hCosOut > 0.008) {
      safeText(g, 'Correlated Sum Geometry', 960, 64, 34, 'anchor', {
        color: P.white,
        a: intro * hCosOut,
        weight: 700,
      });
    }
    if (hCosIn > 0.008) {
      g.tex(
        `\\text{Correlated Sum Geometry: }\\; \\textcolor{${P.purple}}{\\rho = \\cos\\theta}`,
        960,
        64,
        36,
        'formula',
        {color: P.white, a: hCosIn, glow: 10},
      );
    }

    // =========================================================================
    // LEFT 1:1 EUCLIDEAN VECTOR THEATER (x in [90..1015], y in [145..820])
    // =========================================================================

    // Live top-left angular telemetry (y = 148): neutral theta on tEuclid, then rho = cos(theta) strictly on tCosTheta
    const degVal = Math.round((theta * 180) / Math.PI);
    if (tEuclid > 0.008 && hCosOut > 0.008) {
      g.tex(`\\textcolor{${P.purple}}{\\theta = ${degVal}^\\circ}`, 535, 148, 27, 'formula', {
        color: P.white,
        a: tEuclid * hCosOut,
        glow: 8,
      });
    }
    if (hCosIn > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\theta = ${degVal}^\\circ} \\qquad\\cdot\\qquad \\textcolor{${P.gold}}{\\rho = \\cos\\theta = ${fmtSigned(rho, 2)}}`,
        535,
        148,
        27,
        'formula',
        {color: P.white, a: hCosIn, glow: 10},
      );
    }

    // Subtle polar locus circle of radius sigma_Y centered at tip A (shows exact sweep arc of v!)
    const locusPts = mathArcPoints(AX, AY, LY, 0, Math.PI, 64);
    g.path(locusPts, P.axis, 1.5, intro * 0.48, false, true, 0);
    // Crisp landmark dots & degree labels positioned cleanly outside all vectors & arcs!
    drawGlowDot(g, AX + LY, AY, 4.5, P.coral, {a: intro * 0.72, glow: 6});
    drawGlowDot(g, AX, AY - LY, 4.5, P.cyan, {a: intro * 0.72, glow: 6});
    drawGlowDot(g, AX - LY, AY, 4.5, P.green, {a: intro * 0.72, glow: 6});
    g.tex(`0^\\circ`, AX + LY + 28, AY - 20, 19, 'formula', {color: P.coral, a: intro * 0.82});
    g.tex(`90^\\circ`, AX, AY - LY - 26, 19, 'formula', {color: P.cyan, a: intro * 0.82});
    g.tex(`180^\\circ`, AX - LY, AY + 28, 19, 'formula', {color: P.green, a: intro * 0.82});

    // Translucent parallelogram / triangle fill when non-collinear (smoothly vanishes as sinT -> 0)
    const triFillA = clamp(sinT * 1.4);
    if (triFillA > 0.01) {
      g.poly(
        [
          [OX, OY],
          [AX, AY],
          [BX, BY],
        ],
        {fill: P.green, fillAlpha: 0.09 * triFillA, a: intro, st: 0, main: false},
      );
      // Faint parallelogram completion O -> V0 -> B showing angle theta directly at origin O!
      g.line([OX, OY, V0X, V0Y], P.gold, 2.0, intro * 0.42 * triFillA, false, false, true, 0);
      g.line([V0X, V0Y, BX, BY], P.cyan, 1.4, intro * 0.28 * triFillA, false, false, true, 0);
    }

    // Angle arc theta at origin O (between +x vector u and parallel v vector from O)
    const arcFade = clamp((Math.min(theta, Math.PI - theta) - 0.08) / 0.24);
    if (arcFade > 0.008) {
      const arcR = 52;
      g.path(mathArcPoints(OX, OY, arcR, 0, theta, 32), P.purple, 2.8, intro * arcFade * 0.95, false, false, 10);
      const obtuseU = ease(clamp((theta - 1.1) / 0.8));
      const lblA = mix(theta * 0.5, theta * 0.84, obtuseU);
      g.tex(`\\theta`, OX + Math.cos(lblA) * (arcR + 22), OY - Math.sin(lblA) * (arcR + 22), 23, 'formula', {
        color: P.purple,
        a: intro * arcFade,
        glow: 8,
      });
    }

    // Right-angle square mark glowing brightly near theta = 90 deg (rho = 0 Pythagoras!)
    const orthoGlow = Math.exp(-Math.pow((theta - Math.PI * 0.5) / 0.16, 2));
    if (orthoGlow > 0.02) {
      drawRightAngleCorner(g, AX, AY, -1, 0, 0, -1, 20, P.cyan, intro * orthoGlow * 0.96, 12);
      drawRightAngleCorner(g, OX, OY, 1, 0, 0, -1, 18, P.cyan, intro * orthoGlow * 0.72, 8);
    }

    // Horizontal dotted baseline extension through O-A (for collinear alignment clarity)
    g.line([OX - 16, OY, AX + LY + 24, OY], P.axis, 1.2, intro * 0.36, false, false, true);

    // VECTOR 1 (Cyan): u of length sigma_X from O to A
    g.line([OX, OY, AX, AY], P.cyan, 4.4, intro * 0.98, true, true, false, 12);
    drawGlowDot(g, OX, OY, 5.5, P.white, {a: intro, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{\\sigma_X}`, OX + LX * 0.72, OY + 30, 26, 'formula', {
      a: intro * 0.96,
      glow: 8,
    });

    // VECTOR 2 (Gold): v of length sigma_Y head-to-tail from A to B
    // (When nearly collinear at 180 deg, lift v smoothly by 9px so both arrows remain visually distinct!)
    const colLift = clamp((-rho - 0.90) / 0.10) * -9;
    g.line([AX, AY + colLift, BX, BY + colLift], P.gold, 4.2, intro * 0.98, true, true, false, 12);
    drawGlowDot(g, AX, AY, 5.0, P.gold, {a: intro, glow: 8});

    // Label sigma_Y smoothly outside segment A->B (C-infinity smooth, zero jumps!)
    const vMidX = (AX + BX) * 0.5;
    const vMidY = (AY + BY) * 0.5 + colLift;
    const vOffX = 36 * sinT;
    const vOffY = -34 * (1 - sinT);
    g.tex(`\\textcolor{${P.gold}}{\\sigma_Y}`, vMidX + vOffX, vMidY + vOffY, 26, 'formula', {
      a: intro * 0.96,
      glow: 8,
    });

    // VECTOR 3 (Emerald): Resultant w = u + v from O to B (exact length sigma_{X+Y}!)
    const resLift = clamp((Math.abs(rho) - 0.90) / 0.10) * 10;
    g.line([OX, OY + resLift, BX, BY + resLift], P.green, 4.8, intro * 0.98, true, true, false, 14);
    drawGlowDot(g, BX, BY + resLift, 6.2, P.green, {a: intro, glow: 14});

    // Label sigma_{X+Y} smoothly along outward normal of resultant O->B (zero jumps!)
    const wMidX = (OX + BX) * 0.5;
    const wMidY = (OY + BY) * 0.5;
    const wLen = Math.max(1, resLenPx);
    const wNx = -(BY - OY) / wLen;
    const wNy = (BX - OX) / wLen;
    const lblWX = wMidX - wNx * 38;
    const lblWY = wMidY - wNy * 38;
    g.tex(`\\textcolor{${P.green}}{\\sigma_{X+Y}}`, lblWX, lblWY, 27, 'formula', {
      a: intro * 0.98,
      glow: 10,
    });

    // Lower Euclidean Dimension Brace showing live resultant magnitude ||u + v|| (y = 640..660)
    const brX0 = Math.min(OX, BX);
    const brX1 = Math.max(OX, BX);
    const showBrace = clamp((Math.abs(rho) - 0.85) / 0.15);
    if (showBrace > 0.01 && brX1 - brX0 > 24) {
      drawBrace(g, brX0, brX1, 644, {
        dir: 'down',
        depth: 16,
        color: P.green,
        st: 2.3,
        a: intro * showBrace,
        glow: 8,
      });
    }

    // Live Resultant Length Readout cleanly at bottom-left (y = 776, zero overlap with sigma_X or brace!)
    const [bInitOut, bReg1In] = phaseSwap(tReg1);
    const [bReg1Out, bReg2In] = phaseSwap(tReg2);
    const [bReg2Out, bReg3In] = phaseSwap(tReg3);

    if (intro > 0.008 && bInitOut > 0.008) {
      g.tex(
        `\\text{Resultant Length: }\\; \\frac{\\sigma_{X+Y}}{\\sigma_X} = \\textcolor{${P.green}}{${resRatio.toFixed(2)}}`,
        535,
        748,
        24,
        'formula',
        {color: P.gloss, a: intro * bInitOut * clamp(0.4 + 0.6 * tEuclid)},
      );
    }
    if (bReg1In > 0.008 && bReg1Out > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\text{Aligned } (0^\\circ)}: \\quad \\sigma_{X+Y} = \\sigma_X + \\sigma_Y \\;\\; (\\text{Peak Risk})`,
        535,
        748,
        25,
        'formula',
        {color: P.white, a: bReg1In * bReg1Out, glow: 10},
      );
    }
    if (bReg2In > 0.008 && bReg2Out > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\text{Orthogonal } (90^\\circ)}: \\quad \\sigma_{X+Y} = \\sqrt{\\sigma_X^2 + \\sigma_Y^2} \\;\\; (\\text{Pythagoras})`,
        535,
        748,
        24,
        'formula',
        {color: P.white, a: bReg2In * bReg2Out, glow: 10},
      );
    }
    if (bReg3In > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\text{Opposing } (180^\\circ)}: \\quad \\sigma_{X+Y} = |\\sigma_X - \\sigma_Y| \\;\\; (\\text{Hedging})`,
        535,
        748,
        25,
        'formula',
        {color: P.white, a: bReg3In, glow: 10},
      );
    }

    // Center Vertical Divider (dashed -> arrow = false)
    g.line([992, 134, 992, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // RIGHT ALGEBRA & THREE-REGIME COLUMN (x in [1024..1865], cx = 1445)
    // =========================================================================
    const rCx = 1445;

    if (tSumLaw > 0.008) {
      g.tex(
        `\\operatorname{var}(X + Y) = \\textcolor{${P.cyan}}{\\sigma_X^2} + \\textcolor{${P.gold}}{\\sigma_Y^2} + 2\\operatorname{cov}(X, Y)`,
        rCx,
        172,
        26,
        'formula',
        {color: P.white, a: clamp(tSumLaw * 1.4), write: tSumLaw, glow: 8},
      );
    }
    if (tSubCov > 0.008) {
      g.tex(
        `\\operatorname{cov}(X, Y) = \\textcolor{${P.purple}}{\\rho}\\,\\textcolor{${P.cyan}}{\\sigma_X}\\,\\textcolor{${P.gold}}{\\sigma_Y}`,
        rCx,
        246,
        26,
        'formula',
        {color: P.gloss, a: clamp(tSubCov * 1.4), write: tSubCov, glow: 6},
      );
    }

    // Hero Law of Cosines Band (y = 304..408)
    if (tCosLaw > 0.008) {
      drawPolyStrip(g, 1028, 304, 1854, 406, {
        fill: P.green,
        fillAlpha: 0.12 * tCosLaw,
        st: 0,
        a: tCosLaw,
      });
      drawVelvetRule(g, 1028, 1854, 302, P.green, {a: tCosLaw * 0.9, double: true, glow: 10});
      drawVelvetRule(g, 1028, 1854, 408, P.green, {a: tCosLaw * 0.9, glow: 10});
      g.tex(
        `\\textcolor{${P.green}}{\\sigma_{X+Y}^2} = \\textcolor{${P.cyan}}{\\sigma_X^2} + \\textcolor{${P.gold}}{\\sigma_Y^2} + 2\\,\\textcolor{${P.purple}}{\\rho}\\,\\textcolor{${P.cyan}}{\\sigma_X}\\,\\textcolor{${P.gold}}{\\sigma_Y}`,
        rCx,
        356,
        30,
        'formula',
        {color: P.white, a: clamp(tCosLaw * 1.4), write: tCosLaw, glow: 12},
      );
    }

    // Euclid Law of Cosines correspondence (y = 468)
    if (tEuclid > 0.008) {
      g.tex(
        `\\text{Euclid: }\\; \\|\\mathbf{u} + \\mathbf{v}\\|^2 = \\|\\mathbf{u}\\|^2 + \\|\\mathbf{v}\\|^2 + 2\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\textcolor{${P.purple}}{\\cos\\theta}`,
        rCx,
        466,
        22,
        'formula',
        {color: P.lightCyan, a: clamp(tEuclid * 1.4), write: tEuclid, glow: 6},
      );
      drawVelvetRule(g, 1032, 1850, 508, P.axis, {a: tEuclid * 0.45, glow: 0});
    }

    // Three Landmark Regime Rows (y = 562, 658, 756) — smoothly highlight as angle visits each!
    const act1 = tReg1 * (1 - 0.55 * u2);
    const act2 = tReg2 * (1 - 0.55 * u3);
    const act3 = tReg3;

    if (tReg1 > 0.008) {
      drawPolyStrip(g, 1032, 526, 1850, 598, {fill: P.coral, fillAlpha: 0.12 * act1, a: tReg1});
      g.tex(
        `\\textcolor{${P.coral}}{\\rho = +1}\\; (0^\\circ): \\quad \\sigma_{X+Y} = \\sigma_X + \\sigma_Y`,
        rCx,
        562,
        26,
        'formula',
        {color: P.white, a: clamp(tReg1 * 1.4) * mix(0.62, 1.0, act1), write: tReg1, glow: 10 * act1},
      );
    }
    if (tReg2 > 0.008) {
      drawPolyStrip(g, 1032, 622, 1850, 694, {fill: P.cyan, fillAlpha: 0.12 * act2, a: tReg2});
      g.tex(
        `\\textcolor{${P.cyan}}{\\rho = 0}\\; (90^\\circ): \\quad \\sigma_{X+Y} = \\sqrt{\\sigma_X^2 + \\sigma_Y^2}`,
        rCx,
        658,
        26,
        'formula',
        {color: P.white, a: clamp(tReg2 * 1.4) * mix(0.62, 1.0, act2), write: tReg2, glow: 10 * act2},
      );
    }
    if (tReg3 > 0.008) {
      drawPolyStrip(g, 1032, 720, 1850, 792, {fill: P.green, fillAlpha: 0.14 * act3, a: tReg3});
      g.tex(
        `\\textcolor{${P.green}}{\\rho = -1}\\; (180^\\circ): \\quad \\sigma_{X+Y} = |\\sigma_X - \\sigma_Y|`,
        rCx,
        756,
        26,
        'formula',
        {color: P.white, a: clamp(tReg3 * 1.4), write: tReg3, glow: 12 * act3},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s47: ARCHIVAL 300gsm COTTON-PAPER PLATE #3 (Section 4.2)
  // frames=4364 | speechFrames=4325 | floor(0.65 * 4364) = 2836
  // - EXCLUSIVELY PAPER_INK as INK inside g.paper([104, 64, 1712, 790], ...)
  // - ZERO g.rect() boxes, fountain-pen g.tex, watercolor washes & booktabs rules
  // - ALL animations settle STRICTLY BEFORE f = 2836 (last settles f = 2828!)
  //   -> 60-frame static-shimmer = 0 across ENTIRE final third (f = 2924..4363)!
  // --------------------------------------------------------------------------
  s47_covariance_correlation_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftCov = onAt(b, 428, 72); // SEG 02: left column covariance def + shortcut (settles 500)
    const tCompass = onAt(b, 1020, 72); // SEG 03: watercolor 4-quadrant compass + self-cov = var(X) (settles 1092)
    const tSumVar = onAt(b, 1495, 76); // SEG 04: correlated sum variance formula (settles 1571)
    const tTypoDiamond = onAt(b, 1994, 72); // SEG 05: no extra 2 warning + 4-point diamond counterexample (settles 2066)
    const tRightRho = onAt(b, 2500, 76); // SEG 06: right column dimensionless correlation rho + invariance (settles 2576)
    const tRightComplete = onAt(b, 2748, 80); // Completes Cauchy-Schwarz, |rho|=1 line & cosine triangle (settles 2828 < 2836!)

    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 604113);

    // Top Archival Header & Double Booktabs Rule
    safeText(g, 'Plate III  ·  Covariance & Correlation', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 11  ·  § 4.2', px + pw - 46, py + 40, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 601});

    // Center Vertical Archival Column Spine (x = 954)
    if (tLeftCov > 0.005) {
      g.inkLine([954, py + 82, 954, py + 716], INK.faintRule, {
        st: 1.4,
        a: tLeftCov * 0.64,
        t: tLeftCov,
        wobble: 0.24,
        wetTip: false,
        seed: 607,
      });
    }

    // =========================================================================
    // LEFT COLUMN TOP: (I) Covariance Definition, Shortcut & 4-Quadrant Compass
    // =========================================================================
    if (tLeftCov > 0.005) {
      safeText(g, '(I)  Covariance & Four-Quadrant Signs', px + 50, py + 104, 21, 'gloss', {
        color: INK.prussian,
        a: tLeftCov,
        align: 'left',
        weight: 700,
      });
      g.watercolor([px + 48, py + 124, 774, 246], INK.prussianWash, {a: tLeftCov * 0.11, t: tLeftCov, seed: 613});

      g.tex(
        `\\textcolor{${INK.prussian}}{\\operatorname{cov}(X, Y)} = \\mathbb{E}\\bigl[(X - \\mathbb{E}[X])(Y - \\mathbb{E}[Y])\\bigr]`,
        px + 336,
        py + 162,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tLeftCov * 1.4), write: tLeftCov, ink: 'fountain'},
      );
      g.tex(
        `= \\mathbb{E}[XY] - \\mathbb{E}[X]\\,\\mathbb{E}[Y]`,
        px + 336,
        py + 224,
        24,
        'formula',
        {color: INK.ochre, a: clamp(tLeftCov * 1.4), write: tLeftCov, ink: 'fountain'},
      );
    }

    // Hand-inked Watercolor 4-Quadrant Sign Compass + Self-Covariance Identity
    if (tCompass > 0.005) {
      const qCx = px + 706;
      const qCy = py + 244;
      const qR = 64;
      // Q1 & Q3 emerald wash (+), Q2 & Q4 vermilion wash (-)
      g.watercolor([qCx + 2, qCy - qR, qR - 2, qR - 2], INK.emeraldWash, {a: tCompass * 0.28, t: tCompass, seed: 617});
      g.watercolor([qCx - qR, qCy + 2, qR - 2, qR - 2], INK.emeraldWash, {a: tCompass * 0.28, t: tCompass, seed: 619});
      g.watercolor([qCx - qR, qCy - qR, qR - 2, qR - 2], INK.vermilionWash, {a: tCompass * 0.26, t: tCompass, seed: 631});
      g.watercolor([qCx + 2, qCy + 2, qR - 2, qR - 2], INK.vermilionWash, {a: tCompass * 0.26, t: tCompass, seed: 641});

      g.inkLine([qCx - qR - 10, qCy, qCx + qR + 12, qCy], INK.carbon, {st: 1.7, a: tCompass * 0.9, arrow: true, wobble: 0.18, wetTip: false, seed: 643});
      g.inkLine([qCx, qCy + qR + 10, qCx, qCy - qR - 12], INK.carbon, {st: 1.7, a: tCompass * 0.9, arrow: true, wobble: 0.18, wetTip: false, seed: 647});

      g.tex(`+`, qCx + 32, qCy - 32, 23, 'formula', {color: INK.emerald, a: tCompass, ink: 'fountain'});
      g.tex(`+`, qCx - 32, qCy + 32, 23, 'formula', {color: INK.emerald, a: tCompass, ink: 'fountain'});
      g.tex(`-`, qCx - 32, qCy - 32, 23, 'formula', {color: INK.vermilion, a: tCompass, ink: 'fountain'});
      g.tex(`-`, qCx + 32, qCy + 32, 23, 'formula', {color: INK.vermilion, a: tCompass, ink: 'fountain'});

      // Positive diagonal ink dots inside Q1 & Q3
      for (const [dx, dy] of [[18, -16], [42, -38], [26, -44], [-20, 18], [-40, 36], [-28, 44]] as const) {
        g.dot(qCx + dx, qCy + dy, 2.8, INK.emerald, tCompass * 0.85);
      }

      g.tex(
        `\\textcolor{${INK.emerald}}{\\operatorname{cov}(X, X) = \\operatorname{var}(X)}, \\quad \\operatorname{cov}(aX+b, Y) = a\\operatorname{cov}(X, Y)`,
        px + 336,
        py + 318,
        19,
        'formula',
        {color: INK.carbon, a: clamp(tCompass * 1.4), write: tCompass, ink: 'fountain'},
      );
    }

    // =========================================================================
    // LEFT COLUMN BOTTOM: (II) Correlated Sum Variance, No-2 Note & Diamond Trap
    // =========================================================================
    if (tSumVar > 0.005) {
      g.booktabsRule(px + 48, 932, py + 390, INK.faintRule, {a: tSumVar * 0.72, t: tSumVar, double: false, seed: 653});
      safeText(g, '(II)  Correlated Sums & Uncorrelated Trap', px + 50, py + 424, 21, 'gloss', {
        color: INK.ochre,
        a: tSumVar,
        align: 'left',
        weight: 700,
      });
      g.watercolor([px + 48, py + 446, 774, 260], INK.ochreWash, {a: tSumVar * 0.11, t: tSumVar, seed: 659});

      g.tex(
        `\\operatorname{var}\\!\\left(\\sum_{i=1}^n X_i\\right) = \\sum_{i=1}^n \\operatorname{var}(X_i) + \\textcolor{${INK.vermilion}}{\\sum_{i \\neq j}} \\operatorname{cov}(X_i, X_j)`,
        px + 436,
        py + 494,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tSumVar * 1.4), write: tSumVar, ink: 'fountain'},
      );
    }

    if (tTypoDiamond > 0.005) {
      // Ordered-pair no-2 warning on lower-left
      g.tex(
        `\\textcolor{${INK.vermilion}}{\\text{No extra } 2}\\text{ on ordered pairs } (i \\neq j)`,
        px + 290,
        py + 576,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tTypoDiamond * 1.4), write: tTypoDiamond, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.emerald}}{X \\perp Y \\Rightarrow \\operatorname{cov} = 0}, \\quad \\textcolor{${INK.vermilion}}{\\operatorname{cov} = 0 \\not\\Rightarrow X \\perp Y}`,
        px + 290,
        py + 648,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tTypoDiamond * 1.4), write: tTypoDiamond, ink: 'fountain'},
      );

      // Hand-inked 4-point symmetric diamond counterexample (cx = px + 706, cy = py + 622)
      const dCx = px + 706;
      const dCy = py + 622;
      const dR = 54;
      g.watercolor([dCx - dR - 6, dCy - dR - 6, dR * 2 + 12, dR * 2 + 12], INK.vermilionWash, {a: tTypoDiamond * 0.15, seed: 661});
      g.inkLine([dCx - dR - 14, dCy, dCx + dR + 14, dCy], INK.sepia, {st: 1.4, a: tTypoDiamond * 0.8, wobble: 0.16, wetTip: false, seed: 673});
      g.inkLine([dCx, dCy + dR + 14, dCx, dCy - dR - 14], INK.sepia, {st: 1.4, a: tTypoDiamond * 0.8, wobble: 0.16, wetTip: false, seed: 677});
      // Faint diamond perimeter
      const dPts: Point[] = [
        [dCx + dR, dCy],
        [dCx, dCy - dR],
        [dCx - dR, dCy],
        [dCx, dCy + dR],
      ];
      for (let i = 0; i < 4; i++) {
        const aPt = dPts[i];
        const bPt = dPts[(i + 1) % 4];
        g.inkLine([aPt[0], aPt[1], bPt[0], bPt[1]], INK.vermilion, {st: 1.5, a: tTypoDiamond * 0.72, dashed: true, wobble: 0.15, wetTip: false, seed: 683 + i});
      }
      for (const [dx, dy] of dPts) {
        g.dot(dx, dy, 5.2, INK.vermilion, tTypoDiamond);
      }
      g.tex(`XY = 0`, dCx + 58, dCy - 50, 17, 'formula', {color: INK.vermilion, a: tTypoDiamond * 0.92, ink: 'fountain'});
    }

    // =========================================================================
    // RIGHT COLUMN TOP: (III) Dimensionless Correlation & Scale Invariance
    // =========================================================================
    const rCx = 1372;
    if (tRightRho > 0.005) {
      safeText(g, '(III)  Dimensionless Correlation Coefficient', 980, py + 104, 21, 'gloss', {
        color: INK.iris,
        a: tRightRho,
        align: 'left',
        weight: 700,
      });
      g.watercolor([980, py + 126, 784, 114], INK.goldWash, {a: tRightRho * 0.24, t: tRightRho, seed: 691});

      g.tex(
        `\\textcolor{${INK.prussian}}{\\rho(X, Y)} = \\frac{\\operatorname{cov}(X, Y)}{\\textcolor{${INK.prussian}}{\\sigma_X}\\,\\textcolor{${INK.ochre}}{\\sigma_Y}} = \\mathbb{E}[\\tilde{X}\\tilde{Y}]`,
        rCx,
        py + 184,
        32,
        'formula',
        {color: INK.carbon, a: clamp(tRightRho * 1.4), write: tRightRho, ink: 'fountain'},
      );
      g.tex(
        `\\rho(aX + b,\\, Y) = \\textcolor{${INK.iris}}{\\operatorname{sign}(a)}\\,\\rho(X, Y) \\qquad (a \\neq 0)`,
        rCx,
        py + 278,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tRightRho * 1.4), write: tRightRho, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN BOTTOM: (IV) Cauchy-Schwarz, |rho|=1 Line & Cosine Triangle
    // Settles COMPLETELY at f = 2828 < 2836 = floor(0.65 * 4364)!
    // =========================================================================
    if (tRightComplete > 0.005) {
      g.booktabsRule(976, px + pw - 48, py + 318, INK.faintRule, {a: tRightComplete * 0.72, t: tRightComplete, double: false, seed: 701});
      safeText(g, '(IV)  Bounds, Linearity & Law of Cosines', 980, py + 350, 21, 'gloss', {
        color: INK.emerald,
        a: tRightComplete,
        align: 'left',
        weight: 700,
      });
      g.watercolor([980, py + 372, 784, 334], INK.emeraldWash, {a: tRightComplete * 0.11, t: tRightComplete, seed: 709});

      // Two-line Cauchy-Schwarz Bound
      g.tex(
        `\\operatorname{var}(\\tilde{X} \\pm \\tilde{Y}) = 2(1 \\pm \\rho) \\ge 0 \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{|\\rho| \\le 1}`,
        rCx,
        py + 412,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tRightComplete * 1.4), write: tRightComplete, ink: 'fountain'},
      );

      // Zero-Residual Extreme Line Proof
      g.tex(
        `\\operatorname{var}(\\tilde{Y} - \\rho\\tilde{X}) = \\textcolor{${INK.vermilion}}{1 - \\rho^2} = 0 \\;\\Longleftrightarrow\\; Y - \\mathbb{E}[Y] = c(X - \\mathbb{E}[X])`,
        rCx,
        py + 478,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightComplete * 1.4), write: tRightComplete, ink: 'fountain'},
      );

      // Hand-inked Miniature A (bottom-right left): |rho| = 1 Exact Straight Line
      const lX0 = 1004;
      const lY0 = py + 686;
      const lW = 152;
      const lH = 128;
      g.watercolor([lX0, lY0 - lH, lW, lH], INK.irisWash, {a: tRightComplete * 0.15, seed: 719});
      g.inkLine([lX0 - 6, lY0 - lH * 0.5, lX0 + lW + 8, lY0 - lH * 0.5], INK.sepia, {st: 1.3, a: tRightComplete * 0.72, wobble: 0.16, wetTip: false, seed: 727});
      g.inkLine([lX0 + lW * 0.5, lY0 + 6, lX0 + lW * 0.5, lY0 - lH - 6], INK.sepia, {st: 1.3, a: tRightComplete * 0.72, wobble: 0.16, wetTip: false, seed: 733});
      g.inkLine([lX0 + 18, lY0 - 16, lX0 + lW - 18, lY0 - lH + 16], INK.emerald, {st: 2.3, a: tRightComplete * 0.94, t: tRightComplete, wobble: 0.14, wetTip: false, seed: 739});
      for (let i = 0; i < 7; i++) {
        const u = 0.16 + (i / 6) * 0.68;
        g.dot(mix(lX0 + 18, lX0 + lW - 18, u), mix(lY0 - 16, lY0 - lH + 16, u), 3.3, INK.emerald, tRightComplete);
      }
      g.tex(`|\\rho| = 1`, lX0 + lW * 0.5, lY0 - lH - 18, 18, 'formula', {color: INK.emerald, a: tRightComplete, ink: 'fountain'});

      // Hand-inked Miniature B (bottom-right right): Exact Cosine Vector Triangle + Equation!
      const tOx = 1218;
      const tOy = py + 668;
      const tAx = tOx + 126;
      const tAy = tOy;
      const tBx = tAx + 52; // cos(52 deg) * 85
      const tBy = tAy - 68; // sin(52 deg) * 85
      g.poly(
        [
          [tOx, tOy],
          [tAx, tAy],
          [tBx, tBy],
        ],
        {fill: INK.goldWash, fillAlpha: 0.24, a: tRightComplete, st: 0},
      );
      g.inkLine([tOx, tOy, tAx, tAy], INK.prussian, {st: 2.6, a: tRightComplete, arrow: true, wobble: 0.14, wetTip: false, seed: 743});
      g.inkLine([tAx, tAy, tBx, tBy], INK.ochre, {st: 2.6, a: tRightComplete, arrow: true, wobble: 0.14, wetTip: false, seed: 751});
      g.inkLine([tOx, tOy, tBx, tBy], INK.emerald, {st: 2.8, a: tRightComplete, arrow: true, wobble: 0.14, wetTip: false, seed: 757});
      g.tex(`\\sigma_X`, (tOx + tAx) * 0.5, tOy + 20, 18, 'formula', {color: INK.prussian, a: tRightComplete, ink: 'fountain'});
      g.tex(`\\sigma_Y`, (tAx + tBx) * 0.5 + 22, (tAy + tBy) * 0.5 + 6, 18, 'formula', {color: INK.ochre, a: tRightComplete, ink: 'fountain'});
      g.tex(`\\sigma_{X+Y}`, (tOx + tBx) * 0.5 - 24, (tOy + tBy) * 0.5 - 20, 18, 'formula', {color: INK.emerald, a: tRightComplete, ink: 'fountain'});

      // Cosine identity beside hand-inked triangle (cx = 1602)
      g.tex(
        `\\sigma_{X+Y}^2 = \\sigma_X^2 + \\sigma_Y^2 + 2\\rho\\sigma_X\\sigma_Y`,
        1594,
        py + 604,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightComplete * 1.4), write: tRightComplete, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.iris}}{\\rho = \\cos\\theta}`,
        1594,
        py + 662,
        22,
        'formula',
        {color: INK.iris, a: clamp(tRightComplete * 1.4), write: tRightComplete, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 761});
    safeText(g, 'Quadrants · Sum Variance · Cauchy-Schwarz · Law of Cosines', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.2', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s48: MIT 6.041 Lecture 11 Grand Constellation — Twin-Hemisphere Finale
  // frames=5069 | speechFrames=4979 | maxAnimFinish<=4964
  // - Pure #000000 cosmos, ZERO g.rect() boxes, uniform P(...) notation!
  // --------------------------------------------------------------------------
  s48_l11_grand_constellation: (g, b) => {
    const intro = b.intro(0.55);
    const tWestHub = onAt(b, 442, 84); // "western sky shines Section 4.1 Derived & Convolution[442..706]"
    const tN1 = onAt(b, 790, 88); // "unit square two step CDF solved Z = Y/X, infinite mean[790..1374]"
    const tN2 = onAt(b, 1438, 88); // "strictly monotonic maps inverse slope shortcut[1438..1892]"
    const tN3 = onAt(b, 1974, 88); // "independent sums W = X + Y convolution[1974..2380]"
    const tGauss = onAt(b, 2459, 92); // "Gaussian closure: summed normals stay strictly normal[2459..2840]"
    const tEastHub = onAt(b, 2962, 84); // "eastern sky glows Section 4.2 Covariance & Correlation[2962..3170]"
    const tN4 = onAt(b, 3253, 88); // "Four quadrant covariance powers correlated sum variance[3253..3497]"
    const tN5 = onAt(b, 3552, 88); // "zero covariance misses nonlinear dependence[3552..3719]"
    const tN6 = onAt(b, 3811, 92); // "Standardization removes units, rho in [-1,+1], |rho|=1 line[3811..4259]"
    const tL12 = onAt(b, 4345, 92); // "Tomorrow's recitation ... Lecture 12 conditional E & var[4345..4696]"
    const tUnify = onAt(b, 4758, 96); // "Thank you for joining Lecture 11 ... see you in L12[4758..4956]" (settles 4854 <= 4964)

    const [coreOut, coreIn] = phaseSwap(tUnify);

    // Subtle deterministic background starfield (100% static -> 0 shimmer!)
    const stars: readonly [number, number, number][] = [
      [108, 122, 1.8], [210, 292, 1.4], [140, 692, 1.7], [330, 796, 1.5],
      [688, 260, 1.5], [750, 565, 1.4], [1170, 260, 1.5], [1210, 565, 1.4],
      [1790, 124, 1.8], [1712, 296, 1.4], [1802, 694, 1.7], [1602, 796, 1.5],
      [818, 142, 1.3], [1102, 142, 1.3], [652, 444, 1.5], [1268, 444, 1.5],
    ];
    for (const [sx, sy, sr] of stars) {
      g.dot(sx, sy, sr, P.gloss, intro * 0.42);
    }

    // Top Serene Header
    safeText(g, 'MIT 6.041  ·  Lecture 11 Grand Constellation', 960, 54, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    drawVelvetRule(g, 520, 1400, 84, P.gold, {a: intro * 0.56, glow: 8});

    // Twin Hemisphere Celestial Titles (cleanly clear of all 6 node rings & central core!)
    if (tWestHub > 0.008) {
      safeText(g, '§ 4.1  ·  Derived & Convolution', 738, 144, 21, 'anchor', {
        color: P.cyan,
        a: tWestHub,
        weight: 700,
      });
    }
    if (tEastHub > 0.008) {
      safeText(g, '§ 4.2  ·  Covariance & Correlation', 1182, 144, 21, 'anchor', {
        color: P.gold,
        a: tEastHub,
        weight: 700,
      });
    }

    // Outer Celestial Perimeter Arcs (bloom cleanly on tUnify, ZERO text crossings!)
    if (tUnify > 0.008) {
      drawCalloutArc(g, [542, 182], [1378, 182], {
        bend: 0.09,
        color: P.gold,
        st: 1.9,
        a: tUnify * 0.56,
        t: tUnify,
        arrow: false,
        glow: 10,
      });
      drawCalloutArc(g, [356, 236], [225, 354], {
        bend: 0.14,
        color: P.cyan,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      drawCalloutArc(g, [232, 622], [380, 704], {
        bend: -0.16,
        color: P.cyan,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      drawCalloutArc(g, [1564, 236], [1695, 354], {
        bend: -0.14,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      drawCalloutArc(g, [1688, 622], [1540, 704], {
        bend: 0.16,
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
    // CENTRAL RADIANT CORE at (960, 386)
    // =========================================================================
    const cX = 960;
    const cY = 386;
    g.poly(ellipsePoints(cX, cY, 108, 108, 56), {
      fill: P.purple,
      fillAlpha: mix(0.10, 0.17, tUnify),
      a: intro,
      st: 0,
      main: false,
    });
    drawRing(g, cX, cY, 108, P.gold, {st: 2.8, a: intro * 0.92, glow: 14});
    drawRing(g, cX, cY, 122, P.cyan, {st: 1.3, a: intro * mix(0.42, 0.78, tUnify), glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{f_X * f_Y} \\;\\cdot\\; \\textcolor{${P.gold}}{\\rho}`, cX, cY - 16, 34, 'formula', {
      a: intro,
      glow: 12,
    });
    if (intro > 0.005 && coreOut > 0.005) {
      safeText(g, 'Chapter 4 Map', cX, cY + 32, 20, 'anchor', {
        color: P.lightCyan,
        a: intro * coreOut * 0.94,
        weight: 700,
      });
    }
    if (coreIn > 0.005) {
      safeText(g, 'Lecture 11 Map', cX, cY + 32, 20, 'anchor', {
        color: P.gold,
        a: coreIn,
        weight: 700,
      });
    }

    // =========================================================================
    // NODE 1 (Top-Left · 445, 212): Two-RV Ratio Z = Y / X on Unit Square
    // =========================================================================
    if (tN1 > 0.008) {
      const nX = 445;
      const nY = 212;
      drawCalloutArc(g, [cX - 96, cY - 46], [nX + 98, nY + 32], {
        bend: 0.14,
        color: P.cyan,
        st: 2.2,
        a: tN1 * 0.82,
        t: tN1,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 78, P.cyan, {st: 2.0, a: tN1 * 0.72, glow: 10});
      g.poly(ellipsePoints(nX, nY, 78, 78, 44), {fill: P.cyan, fillAlpha: 0.06 * tN1, a: tN1, st: 0, main: false});

      // Miniature unit square [0,1]^2 sliced by golden slope ray y = zx
      const s0x = nX - 36;
      const s0y = nY + 32;
      const sW = 72;
      g.poly(
        [
          [s0x, s0y],
          [s0x + sW, s0y],
          [s0x + sW, s0y - sW * 0.62],
        ],
        {fill: P.green, fillAlpha: 0.34, a: tN1, st: 0},
      );
      g.path(
        [
          [s0x, s0y],
          [s0x + sW, s0y],
          [s0x + sW, s0y - sW],
          [s0x, s0y - sW],
          [s0x, s0y],
        ],
        P.cyan,
        2.0,
        tN1 * 0.9,
        false,
        false,
        6,
      );
      g.line([s0x, s0y, s0x + sW + 6, s0y - sW * 0.67], P.gold, 2.8, tN1 * 0.96, false, true, false, 10);

      safeText(g, 'Two-Variable Ratio', nX, 114, 21, 'anchor', {color: P.cyan, a: tN1, weight: 700});
      g.tex(`Z = Y/X, \\quad \\mathbb{E}[Z] = \\infty`, nX, 320, 20, 'formula', {
        color: P.white,
        a: clamp(tN1 * 1.4),
        write: tN1,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 2 (Far-Left · 225, 480): Strictly Monotonic Inverse-Slope Shortcut
    // =========================================================================
    if (tN2 > 0.008) {
      const nX = 225;
      const nY = 480;
      drawCalloutArc(g, [cX - 118, cY + 24], [nX + 92, nY - 12], {
        bend: 0.10,
        color: P.purple,
        st: 2.2,
        a: tN2 * 0.82,
        t: tN2,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 76, P.purple, {st: 2.0, a: tN2 * 0.72, glow: 10});
      g.poly(ellipsePoints(nX, nY, 76, 76, 44), {fill: P.purple, fillAlpha: 0.06 * tN2, a: tN2, st: 0, main: false});

      // Miniature flat-steep-flat S-curve + twin U-shaped bimodal peaks
      g.line([nX - 48, nY + 30, nX + 48, nY + 30], P.gloss, 1.3, tN2 * 0.7);
      const sPts: Point[] = [];
      for (let i = 0; i <= 22; i++) {
        const u = i / 22;
        const s = 1 / (1 + Math.exp(-8 * (u - 0.5)));
        sPts.push([mix(nX - 44, nX + 44, u), mix(nY + 26, nY - 30, s)]);
      }
      g.path(sPts, P.purple, 2.8, tN2 * 0.96, false, false, 8);
      // Tiny emerald U-peaks flanking the left vertical edge
      const uPts: Point[] = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const yv = mix(nY + 24, nY - 26, u);
        const bulge = 18 * Math.pow(Math.abs(2 * u - 1), 2.4) + 3;
        uPts.push([nX - 46 + bulge, yv]);
      }
      g.path(uPts, P.green, 2.4, tN2 * 0.9, false, false, 8);

      safeText(g, 'Monotonic Shortcut', nX, 382, 21, 'anchor', {color: P.purple, a: tN2, weight: 700});
      g.tex(`f_Y(y) = \\frac{f_X(h(y))}{|g'(h(y))|}`, nX, 588, 21, 'formula', {
        color: P.white,
        a: clamp(tN2 * 1.4),
        write: tN2,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 3 (Bottom-Left · 460, 704): Flip & Slide Convolution (W = X + Y)
    // =========================================================================
    if (tN3 > 0.008) {
      const nX = 460;
      const nY = 704;
      drawCalloutArc(g, [cX - 88, cY + 78], [nX + 86, nY - 46], {
        bend: -0.14,
        color: P.lightCyan,
        st: 2.2,
        a: tN3 * 0.82,
        t: tN3,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 72, P.lightCyan, {st: 2.0, a: tN3 * 0.72, glow: 10});
      g.poly(ellipsePoints(nX, nY, 72, 72, 44), {fill: P.cyan, fillAlpha: 0.06 * tN3, a: tN3, st: 0, main: false});

      // Miniature Uniform tent convolution triangle + discrete stems
      g.line([nX - 48, nY + 24, nX + 48, nY + 24], P.gloss, 1.4, tN3 * 0.72);
      const tentPts: Point[] = [
        [nX - 40, nY + 24],
        [nX, nY - 26],
        [nX + 40, nY + 24],
      ];
      g.poly(tentPts, {fill: P.green, fillAlpha: 0.28, a: tN3, st: 0});
      g.path(tentPts, P.green, 2.8, tN3 * 0.96, false, false, 8);
      for (const [dx, h] of [[-26, 17], [-12, 34], [12, 34], [26, 17]] as const) {
        g.line([nX + dx, nY + 24, nX + dx, nY + 24 - h], P.gold, 2.0, tN3 * 0.8);
      }

      safeText(g, 'Convolution', nX, 610, 21, 'anchor', {color: P.lightCyan, a: tN3, weight: 700});
      g.tex(`f_W(w) = \\int f_X(x)\\,f_Y(w - x)\\,dx`, nX, 806, 20, 'formula', {
        color: P.white,
        a: clamp(tN3 * 1.4),
        write: tN3,
        glow: 6,
      });
    }

    // =========================================================================
    // CENTER-LOWER MEDALLION (960, 560..692): Gaussian Closure Under Addition
    // =========================================================================
    if (tGauss > 0.008) {
      drawVelvetRule(g, 845, 1075, 536, P.green, {a: tGauss * 0.76, glow: 8});
      // Mini twin bells merging into broader emerald Gaussian bell
      const bY = 602;
      g.line([860, bY, 1060, bY], P.gloss, 1.3, tGauss * 0.65);
      const gA: Point[] = [];
      const gB: Point[] = [];
      const gSum: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = (i / 32) * 2 - 1;
        gA.push([960 + u * 94, bY - 40 * Math.exp(-9.5 * (u + 0.34) * (u + 0.34))]);
        gB.push([960 + u * 94, bY - 40 * Math.exp(-9.5 * (u - 0.34) * (u - 0.34))]);
        gSum.push([960 + u * 94, bY - 30 * Math.exp(-3.4 * u * u)]);
      }
      g.path(gA, P.cyan, 2.0, tGauss * 0.8, false, false, 6);
      g.path(gB, P.gold, 2.0, tGauss * 0.8, false, false, 6);
      g.poly([[866, bY], ...gSum, [1054, bY]], {fill: P.green, fillAlpha: 0.22, a: tGauss, st: 0, main: false});
      g.path(gSum, P.green, 2.8, tGauss * 0.98, true, false, 10);

      safeText(g, 'Gaussian Closure', 960, 628, 21, 'anchor', {
        color: P.green,
        a: tGauss,
        weight: 700,
      });
      g.tex(
        `X + Y \\sim \\mathcal{N}(\\mu_X + \\mu_Y,\\; \\sigma_X^2 + \\sigma_Y^2)`,
        960,
        674,
        22,
        'formula',
        {color: P.white, a: clamp(tGauss * 1.4), write: tGauss, glow: 8},
      );
    }

    // =========================================================================
    // NODE 4 (Top-Right · 1475, 212): Four-Quadrant Covariance & Correlated Sums
    // =========================================================================
    if (tN4 > 0.008) {
      const nX = 1475;
      const nY = 212;
      drawCalloutArc(g, [cX + 96, cY - 46], [nX - 98, nY + 32], {
        bend: -0.14,
        color: P.green,
        st: 2.2,
        a: tN4 * 0.82,
        t: tN4,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 78, P.green, {st: 2.0, a: tN4 * 0.72, glow: 10});
      g.poly(ellipsePoints(nX, nY, 78, 78, 44), {fill: P.green, fillAlpha: 0.06 * tN4, a: tN4, st: 0, main: false});

      // Miniature 4-quadrant emerald/coral covariance compass
      drawPolyStrip(g, nX + 2, nY - 42, nX + 42, nY - 2, {fill: P.green, fillAlpha: 0.24, a: tN4});
      drawPolyStrip(g, nX - 42, nY + 2, nX - 2, nY + 42, {fill: P.green, fillAlpha: 0.24, a: tN4});
      drawPolyStrip(g, nX - 42, nY - 42, nX - 2, nY - 2, {fill: P.coral, fillAlpha: 0.22, a: tN4});
      drawPolyStrip(g, nX + 2, nY + 2, nX + 42, nY + 42, {fill: P.coral, fillAlpha: 0.22, a: tN4});
      g.line([nX - 46, nY, nX + 46, nY], P.gloss, 1.5, tN4 * 0.85);
      g.line([nX, nY - 46, nX, nY + 46], P.gloss, 1.5, tN4 * 0.85);
      g.tex(`+`, nX + 22, nY - 22, 22, 'formula', {color: P.green, a: tN4});
      g.tex(`+`, nX - 22, nY + 22, 22, 'formula', {color: P.green, a: tN4});
      g.tex(`-`, nX - 22, nY - 22, 22, 'formula', {color: P.coral, a: tN4});
      g.tex(`-`, nX + 22, nY + 22, 22, 'formula', {color: P.coral, a: tN4});

      safeText(g, 'Covariance & Sums', nX, 114, 21, 'anchor', {color: P.green, a: tN4, weight: 700});
      g.tex(`\\operatorname{cov}(X,Y), \\quad \\sum_{i \\neq j} \\operatorname{cov}(X_i, X_j)`, nX, 320, 20, 'formula', {
        color: P.white,
        a: clamp(tN4 * 1.4),
        write: tN4,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 5 (Far-Right · 1695, 480): Uncorrelated Nonlinear Trap (Diamond)
    // =========================================================================
    if (tN5 > 0.008) {
      const nX = 1695;
      const nY = 480;
      drawCalloutArc(g, [cX + 118, cY + 24], [nX - 92, nY - 12], {
        bend: -0.10,
        color: P.coral,
        st: 2.2,
        a: tN5 * 0.82,
        t: tN5,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 76, P.coral, {st: 2.0, a: tN5 * 0.72, glow: 10});
      g.poly(ellipsePoints(nX, nY, 76, 76, 44), {fill: P.coral, fillAlpha: 0.06 * tN5, a: tN5, st: 0, main: false});

      // Miniature 4-point symmetric diamond counterexample
      const dr = 38;
      g.line([nX - 48, nY, nX + 48, nY], P.gloss, 1.3, tN5 * 0.72);
      g.line([nX, nY - 48, nX, nY + 48], P.gloss, 1.3, tN5 * 0.72);
      g.path(
        [
          [nX + dr, nY],
          [nX, nY - dr],
          [nX - dr, nY],
          [nX, nY + dr],
          [nX + dr, nY],
        ],
        P.coral,
        1.8,
        tN5 * 0.72,
        false,
        true,
        6,
      );
      for (const [dx, dy] of [[dr, 0], [-dr, 0], [0, -dr], [0, dr]] as const) {
        drawGlowDot(g, nX + dx, nY + dy, 5.2, P.coral, {a: tN5, glow: 10});
      }

      safeText(g, 'Uncorrelated Trap', nX, 382, 21, 'anchor', {color: P.coral, a: tN5, weight: 700});
      g.tex(`\\operatorname{cov}(X,Y) = 0 \\;\\not\\Rightarrow\\; X \\perp Y`, nX, 582, 20, 'formula', {
        color: P.white,
        a: clamp(tN5 * 1.4),
        write: tN5,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 6 (Bottom-Right · 1460, 704): Dimensionless Correlation & |rho| = 1 Line
    // =========================================================================
    if (tN6 > 0.008) {
      const nX = 1460;
      const nY = 704;
      drawCalloutArc(g, [cX + 88, cY + 78], [nX - 86, nY - 46], {
        bend: 0.14,
        color: P.gold,
        st: 2.2,
        a: tN6 * 0.82,
        t: tN6,
        arrow: true,
        glow: 8,
      });
      drawRing(g, nX, nY, 72, P.gold, {st: 2.0, a: tN6 * 0.74, glow: 10});
      g.poly(ellipsePoints(nX, nY, 72, 72, 44), {fill: P.gold, fillAlpha: 0.07 * tN6, a: tN6, st: 0, main: false});

      // Miniature correlation exact line + glowing dots on diagonal
      g.line([nX - 44, nY, nX + 44, nY], P.axis, 1.3, tN6 * 0.7);
      g.line([nX, nY - 44, nX, nY + 44], P.axis, 1.3, tN6 * 0.7);
      g.line([nX - 36, nY + 34, nX + 36, nY - 34], P.green, 2.8, tN6 * 0.96, false, true, false, 10);
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        drawGlowDot(g, mix(nX - 30, nX + 30, u), mix(nY + 28, nY - 28, u), 3.6, P.gold, {a: tN6, glow: 8});
      }

      safeText(g, 'Correlation & Linearity', nX, 610, 21, 'anchor', {color: P.gold, a: tN6, weight: 700});
      g.tex(`|\\rho| \\le 1, \\quad |\\rho| = 1 \\text{ Line}`, nX, 806, 21, 'formula', {
        color: P.white,
        a: clamp(tN6 * 1.4),
        write: tN6,
        glow: 8,
      });
    }

    // =========================================================================
    // LECTURE 12 HORIZON RAY at (960, 808) — Cleanly clear of Node 3 & Node 6!
    // =========================================================================
    if (tL12 > 0.008) {
      const hw = 250 * ease(tL12);
      g.line([960 - hw, 766, 960 + hw, 766], P.gold, 1.8, tL12 * 0.8, false, false, false, 8);
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Lecture 12}} \\;\\longrightarrow\\; \\mathbb{E}[X \\mid Y],\\;\\; \\operatorname{var}(X \\mid Y)`,
        960,
        808,
        22,
        'formula',
        {color: P.lightCyan, a: clamp(tL12 * 1.4), write: tL12, glow: 8},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
