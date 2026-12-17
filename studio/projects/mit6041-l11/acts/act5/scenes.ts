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
// Deterministic Exact-Zero-Mean Scatter Clouds & Pure-Geometry Living Helpers
// (Pure #000000 velvet black, ZERO g.rect(), ZERO CJK, ZERO b.t, PALETTE only)
// ============================================================================

/**
 * 24-point upward-sloping scatter cloud with EXACT zero sample mean (0, 0):
 * 20 points in Quadrants I & III (positive xy) + 4 realistic stragglers in Q II & IV.
 */
const POS_CLOUD: readonly Point[] = [
  // Quadrant I (10 points)
  [0.55, 0.70],
  [0.95, 0.45],
  [1.15, 1.35],
  [1.45, 0.95],
  [1.70, 1.85],
  [1.95, 1.40],
  [2.20, 2.35],
  [2.50, 1.95],
  [2.75, 2.65],
  [0.75, 1.25],
  // Quadrant III (10 points, exact opposite pairs -> exact zero mean!)
  [-0.55, -0.70],
  [-0.95, -0.45],
  [-1.15, -1.35],
  [-1.45, -0.95],
  [-1.70, -1.85],
  [-1.95, -1.40],
  [-2.20, -2.35],
  [-2.50, -1.95],
  [-2.75, -2.65],
  [-0.75, -1.25],
  // Subtle negative stragglers in Q II & Q IV (4 points, zero mean)
  [-0.65, 0.55],
  [-1.05, 0.35],
  [0.65, -0.55],
  [1.05, -0.35],
];

/**
 * 24-point downward-sloping scatter cloud with EXACT zero sample mean (0, 0):
 * 20 points in Quadrants II & IV (negative xy) + 4 realistic stragglers in Q I & III.
 */
const NEG_CLOUD: readonly Point[] = POS_CLOUD.map(([x, y]): Point => [x, -y]);

/**
 * 24-point realistic human Height (m) vs. Weight (kg) scatter cloud for s40.
 * Mean ~ (1.725 m, 71.0 kg), strong positive physical correlation.
 */
const HEIGHT_WEIGHT_CLOUD: readonly Point[] = POS_CLOUD.map(([x, y]): Point => [
  1.725 + x * 0.072,
  71.0 + y * 6.4,
]);

/** Pure g.poly translucent quad (ZERO g.rect()). */
function drawQuadBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.2,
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
  if (a <= 0.006 || Math.abs(x1 - x0) < 0.5 || Math.abs(y1 - y0) < 0.5) return;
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

/** Crisp vertical curly brace spanning [y0, y1] along horizontal anchor x (pure Bezier + line). */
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
  if (a <= 0.01 || span < 14) return;
  const s = side === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.17);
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

/** Crisp emerald checkmark path. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8} = {},
): void {
  if (a <= 0.01) return;
  g.path(
    [
      [cx - r * 0.72, cy + r * 0.05],
      [cx - r * 0.16, cy + r * 0.58],
      [cx + r * 0.84, cy - r * 0.58],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Smooth rotated ellipse contour (for s33 continuity from s29 tilted normal ellipse). */
function drawTiltedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  color: string,
  {fillAlpha = 0.08, st = 2.6, a = 1, glow = 8, segs = 64} = {},
): void {
  if (a <= 0.008) return;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * c - ly * s, cy + lx * s + ly * c]);
  }
  if (fillAlpha > 0) {
    g.poly(pts, {fill: color, fillAlpha, a: clamp(a), st: 0, main: false});
  }
  g.path(pts, color, st, clamp(a * 0.94), true, false, glow);
}

/**
 * Origin-centered four-quadrant coordinate axes intersecting at (0, 0).
 * Solid lines carry arrowheads (NEVER dashed with arrow=true!).
 */
function drawOriginAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    axisColor = P.gloss as string,
    xLabel = `\\textcolor{${P.cyan}}{x}`,
    yLabel = `\\textcolor{${P.gold}}{y}`,
    labelSize = 25,
    xTicks = [] as readonly number[],
    yTicks = [] as readonly number[],
    showTickNums = false,
  } = {},
): void {
  if (a <= 0.008) return;
  const ox = ax.px(0);
  const oy = ax.py(0);

  // Horizontal x-axis through y = 0
  g.line([ax.x0, oy, ax.x1 + 14, oy], axisColor, 2.3, clamp(a * 0.9), true, true);
  // Vertical y-axis through x = 0
  g.line([ox, ax.y0, ox, ax.y1 - 14], axisColor, 2.3, clamp(a * 0.9), true, true);

  // Optional clean tick marks
  for (const xt of xTicks) {
    if (Math.abs(xt) < 1e-6) continue;
    const sx = ax.px(xt);
    g.line([sx, oy - 5, sx, oy + 5], axisColor, 1.8, clamp(a * 0.8));
    if (showTickNums) {
      safeText(g, String(xt), sx, oy + 24, 20, 'number', {color: P.gloss, a: clamp(a * 0.85)});
    }
  }
  for (const yt of yTicks) {
    if (Math.abs(yt) < 1e-6) continue;
    const sy = ax.py(yt);
    g.line([ox - 5, sy, ox + 5, sy], axisColor, 1.8, clamp(a * 0.8));
    if (showTickNums) {
      safeText(g, String(yt), ox - 16, sy, 20, 'number', {color: P.gloss, a: clamp(a * 0.85), align: 'right'});
    }
  }

  // Axis tip labels
  if (xLabel) {
    g.tex(xLabel, ax.x1 + 32, oy, labelSize, 'formula', {a: clamp(a * 0.94)});
  }
  if (yLabel) {
    g.tex(yLabel, ox, ax.y1 - 32, labelSize, 'formula', {a: clamp(a * 0.94)});
  }
}

/**
 * Zero-centered covariance tug-of-war gauge (pure g.line + g.poly + drawGlowDot, ZERO g.rect()).
 * `val` in [-1, +1] smoothly shifts fill & needle between coral (-1) and emerald (+1) via crossfade.
 */
function drawSignedGauge(
  g: Stage,
  cx: number,
  cy: number,
  halfW: number,
  val: number,
  {a = 1} = {},
): void {
  if (a <= 0.008) return;
  const v = Math.max(-1, Math.min(1, val));
  const xL = cx - halfW;
  const xR = cx + halfW;
  const barH = 14;

  // Track baseline
  g.line([xL, cy, xR, cy], P.axis, 2.2, clamp(a * 0.75));
  // Zero center notch
  g.line([cx, cy - 22, cx, cy + 22], P.white, 2.2, clamp(a * 0.9));
  safeText(g, '0', cx, cy + 40, 20, 'number', {color: P.gloss, a: clamp(a * 0.85)});
  g.tex(`\\textcolor{${P.coral}}{-}`, xL - 22, cy, 26, 'formula', {a: clamp(a * 0.92)});
  g.tex(`\\textcolor{${P.green}}{+}`, xR + 22, cy, 26, 'formula', {a: clamp(a * 0.92)});

  // Active signed beam (smooth crossfade near 0 so color never snaps!)
  const tipX = cx + v * halfW;
  const posW = clamp((v + 0.08) / 0.16);
  const [coralW, greenW] = crossfade(posW);
  if (Math.abs(tipX - cx) > 1.5) {
    const bx0 = Math.min(cx, tipX);
    const bx1 = Math.max(cx, tipX);
    if (coralW > 0.01) {
      drawQuadBand(g, bx0, cy - barH * 0.5, bx1, cy + barH * 0.5, {
        fill: P.coral,
        fillAlpha: 0.42,
        a: a * coralW,
        glow: 8,
        main: true,
      });
      g.line([cx, cy, tipX, cy], P.coral, 4.2, clamp(a * coralW * 0.95), false, true, false, 10);
    }
    if (greenW > 0.01) {
      drawQuadBand(g, bx0, cy - barH * 0.5, bx1, cy + barH * 0.5, {
        fill: P.green,
        fillAlpha: 0.42,
        a: a * greenW,
        glow: 8,
        main: true,
      });
      g.line([cx, cy, tipX, cy], P.green, 4.2, clamp(a * greenW * 0.95), false, true, false, 10);
    }
  }
  // Smooth glowing pointer orb (dual-layer crossfade)
  if (coralW > 0.01) drawGlowDot(g, tipX, cy, 8.5, P.coral, {a: a * coralW, glow: 12});
  if (greenW > 0.01) drawGlowDot(g, tipX, cy, 8.5, P.green, {a: a * greenW, glow: 12});
}

/** Transient expanding cancel spark ring (blooms and vanishes smoothly over prog in [0, 1]). */
function drawCancelSpark(g: Stage, x: number, y: number, prog: number, color: string, a = 1): void {
  const u = clamp(prog);
  if (a <= 0.01 || u <= 0.01 || u >= 0.99) return;
  const env = Math.sin(u * Math.PI);
  const alpha = clamp(a * env);
  const r = mix(8, 38, ease(u));
  drawRing(g, x, y, r, color, {st: 2.2, a: alpha * 0.85, glow: 10});
}

// ============================================================================
// ACT 5 SCENES — COVARIANCE & VARIANCE OF CORRELATED SUMS (s33 .. s40)
// 100% Frame-Locked to local/tmp/l11_word_sheets/act5_sheet.txt
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s33: Scatter Diagrams — Positive vs. Negative Association
  // frames=3812, speechFrames=3773, holdFrames=0, maxAnimFinish<=3758
  // --------------------------------------------------------------------------
  s33_scatter_clouds_dependence: (g, b) => {
    const intro = b.intro(0.5);
    // Continuity from s29 tilted normal ellipse (SEG 01..02 -> cleanly exits at SEG 03!)
    const tEllipseIn = onAt(b, 48, 72); // 79..137: "tilted normal ellipse"
    const tSec42 = onAt(b, 262, 48); // 262..321: "Section Four Point Two"
    const tCovTag = onAt(b, 678, 52); // 692: "covariance"
    const tRhoTag = onAt(b, 745, 52); // 751: "correlation"
    const tEllipseOut = offAt(b, 835, 58); // 835..913: "Replace continuous contours" (0 by f=893)

    // Twin discrete scatter plots (SEG 03..04)
    const tAxes = onAt(b, 968, 76); // 983..1234: "two contrasting discrete scatter diagrams across x y plane"
    const tDots = onAt(b, 1085, 88); // 1105..1132: "scatter diagrams"
    const tSamplePt = onAt(b, 1315, 56) * offAt(b, 1665, 42); // 1327..1649: "Every plotted dot ... (x,y)"
    const tPosProb = onAt(b, 1565, 48) * offAt(b, 1665, 42); // 1577..1608: "carrying positive probability"

    // Left upward cloud (SEG 05..06)
    const tLeftColor = onAt(b, 1723, 64); // 1723..1763: "left scatter cloud"
    const tLeftSpine = onAt(b, 1834, 92); // 1834..1988: "climbing diagonally from lower left toward upper right"
    const tLeftLarge = onAt(b, 2063, 66); // 2063..2218: "When Y lands large X also tends to be large"

    // Right downward cloud (SEG 07..08)
    const tRightColor = onAt(b, 2437, 64); // 2447..2483: "right scatter cloud"
    const tRightSpine = onAt(b, 2513, 92); // 2513..2677: "sloping decisively downward from upper left to lower right"
    const tRightPair1 = onAt(b, 2772, 62); // 2772..2902: "positive Y pairs mostly with negative X"
    const tRightPair2 = onAt(b, 2960, 62); // 2960..3096: "negative Y pairs mostly with positive X"

    // Opposite directional comparison + single-number synthesis question (SEG 09..10)
    const tCompare = onAt(b, 3223, 64); // 3223..3318: "reveal opposite directional relationships"
    const tSingleNum = onAt(b, 3593, 76); // 3593..3731: "single crisp number" (finishes 3669 <= 3758!)

    // Top Hero Header & Section 4.2 Anchor
    safeText(g, 'Covariance & Dependence', 960, 60, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    if (tSec42 > 0.008) {
      safeText(g, 'Section 4.2', 1780, 60, 23, 'anchor', {color: P.gloss, a: tSec42 * 0.85, weight: 700});
    }

    // ---- PHASE 1: TILTED NORMAL ELLIPSE CONTINUITY FROM s29 (SEG 01..02) ----
    const aEll = tEllipseIn * tEllipseOut;
    if (aEll > 0.008) {
      const ecx = 960;
      const ecy = 468;
      // Subtle centered reference axes behind the tilted ellipse
      g.line([ecx - 310, ecy, ecx + 310, ecy], P.axis, 1.8, aEll * 0.65, true);
      g.line([ecx, ecy + 250, ecx, ecy - 250], P.axis, 1.8, aEll * 0.65, true);
      g.tex(`x`, ecx + 328, ecy, 22, 'formula', {color: P.gloss, a: aEll * 0.72});
      g.tex(`y`, ecx, ecy - 268, 22, 'formula', {color: P.gloss, a: aEll * 0.72});

      // Nested tilted bivariate normal contours (-38 deg in screen y-down = rising diagonally!)
      const tilt = -0.66;
      const rings: readonly [number, number, number][] = [
        [248, 92, 0.05],
        [184, 68, 0.09],
        [118, 44, 0.14],
        [56, 21, 0.20],
      ];
      for (const [rx, ry, fa] of rings) {
        drawTiltedEllipse(g, ecx, ecy, rx * ease(tEllipseIn), ry * ease(tEllipseIn), tilt, P.purple, {
          fillAlpha: fa,
          st: 2.6,
          a: aEll,
          glow: 8,
        });
      }
      // Subtle tilted principal axis (dashed, arrow=false!)
      const dx = Math.cos(tilt) * 270 * ease(tEllipseIn);
      const dy = Math.sin(tilt) * 270 * ease(tEllipseIn);
      g.line([ecx - dx, ecy - dy, ecx + dx, ecy + dy], P.coral, 2.2, aEll * 0.72, false, false, true, 6);

      // Flanking conceptual bridges: Covariance (left) and Correlation (right)
      if (tCovTag > 0.008) {
        const ac = tCovTag * tEllipseOut;
        g.tex(`\\textcolor{${P.green}}{\\mathrm{cov}(X, Y)}`, 400, 468, 38, 'formula', {
          a: clamp(tCovTag * 1.4) * tEllipseOut,
          write: tCovTag,
          glow: 10,
        });
        safeText(g, 'Covariance', 400, 526, 24, 'anchor', {color: P.green, a: ac * 0.9, weight: 700});
        drawCalloutArc(g, [560, 468], [728, 468], {
          bend: -0.18,
          color: P.green,
          st: 2.2,
          a: ac * 0.85,
          t: tCovTag,
          glow: 8,
        });
      }
      if (tRhoTag > 0.008) {
        const ar = tRhoTag * tEllipseOut;
        g.tex(`\\textcolor{${P.purple}}{\\rho(X, Y)}`, 1520, 468, 38, 'formula', {
          a: clamp(tRhoTag * 1.4) * tEllipseOut,
          write: tRhoTag,
          glow: 10,
        });
        safeText(g, 'Correlation', 1520, 526, 24, 'anchor', {color: P.purple, a: ar * 0.9, weight: 700});
        drawCalloutArc(g, [1360, 468], [1192, 468], {
          bend: 0.18,
          color: P.purple,
          st: 2.2,
          a: ar * 0.85,
          t: tRhoTag,
          glow: 8,
        });
      }
    }

    // ---- PHASE 2: TWIN CONTRASTING DISCRETE SCATTER CLOUDS (SEG 03..10) ----
    const axL = createAxes2D({
      x0: 140,
      x1: 796,
      y0: 718,
      y1: 218,
      xRange: [-3.5, 3.5],
      yRange: [-3.3, 3.3],
    });
    const axR = createAxes2D({
      x0: 1124,
      x1: 1780,
      y0: 718,
      y1: 218,
      xRange: [-3.5, 3.5],
      yRange: [-3.3, 3.3],
    });

    if (tAxes > 0.008) {
      // Soft spotlight balance: right dims gently while studying left, then both shine equally!
      const leftStageA = clamp(tAxes * mix(1, 0.72, tRightColor * (1 - tCompare)));
      const rightStageA = clamp(tAxes * mix(1, 0.45, tLeftColor * (1 - tRightColor)));

      // Soft quadrant highlight washes on SEG 06 & SEG 08
      if (tLeftLarge > 0.008) {
        drawQuadBand(g, axL.px(0.1), axL.py(3.15), axL.px(3.25), axL.py(0.1), {
          fill: P.green,
          fillAlpha: 0.13,
          a: tLeftLarge * leftStageA,
        });
      }
      if (tRightPair1 > 0.008) {
        drawQuadBand(g, axR.px(-3.25), axR.py(3.15), axR.px(-0.1), axR.py(0.1), {
          fill: P.coral,
          fillAlpha: 0.13,
          a: tRightPair1 * rightStageA,
        });
      }
      if (tRightPair2 > 0.008) {
        drawQuadBand(g, axR.px(0.1), axR.py(-0.1), axR.px(3.25), axR.py(-3.15), {
          fill: P.coral,
          fillAlpha: 0.13,
          a: tRightPair2 * rightStageA,
        });
      }

      // Draw both origin-centered axes
      drawOriginAxes(g, axL, {a: leftStageA, labelSize: 24});
      drawOriginAxes(g, axR, {a: rightStageA, labelSize: 24});

      // Left Scatter Cloud (smooth neutral -> emerald crossfade, zero snap!)
      const [lNeutA, lGreenA] = crossfade(tLeftColor);
      for (let i = 0; i < POS_CLOUD.length; i++) {
        const [px, py] = POS_CLOUD[i];
        const ptA = ease(clamp((tDots * 1.45) - (i / POS_CLOUD.length) * 0.45));
        if (ptA <= 0.008) continue;
        const sx = axL.px(px);
        const sy = axL.py(py);
        const effA = ptA * leftStageA;
        if (lNeutA > 0.01) {
          drawGlowDot(g, sx, sy, 6.4, P.lightCyan, {a: effA * lNeutA, glow: 8});
        }
        if (lGreenA > 0.01) {
          const isStraggler = px * py < 0;
          drawGlowDot(g, sx, sy, isStraggler ? 5.2 : 6.8, isStraggler ? P.gloss : P.green, {
            a: effA * lGreenA * (isStraggler ? 0.72 : 1),
            glow: isStraggler ? 4 : 11,
          });
        }
      }

      // Right Scatter Cloud (smooth neutral -> coral crossfade, zero snap!)
      const [rNeutA, rCoralA] = crossfade(tRightColor);
      for (let i = 0; i < NEG_CLOUD.length; i++) {
        const [px, py] = NEG_CLOUD[i];
        const ptA = ease(clamp((tDots * 1.45) - (i / NEG_CLOUD.length) * 0.45));
        if (ptA <= 0.008) continue;
        const sx = axR.px(px);
        const sy = axR.py(py);
        const effA = ptA * rightStageA;
        if (rNeutA > 0.01) {
          drawGlowDot(g, sx, sy, 6.4, P.lightCyan, {a: effA * rNeutA, glow: 8});
        }
        if (rCoralA > 0.01) {
          const isStraggler = px * py > 0;
          drawGlowDot(g, sx, sy, isStraggler ? 5.2 : 6.8, isStraggler ? P.gloss : P.coral, {
            a: effA * rCoralA * (isStraggler ? 0.72 : 1),
            glow: isStraggler ? 4 : 11,
          });
        }
      }

      // SEG 04: Representative dot (x, y) spotlight with P(x, y) > 0 (outermost Q1 dot -> wide-open black space!)
      if (tSamplePt > 0.008) {
        const [rx, ry] = POS_CLOUD[8]; // (2.75, 2.65)
        const sx = axL.px(rx);
        const sy = axL.py(ry);
        g.line([sx, axL.py(0), sx, sy], P.gold, 2.0, tSamplePt * 0.78, false, false, true);
        g.line([axL.px(0), sy, sx, sy], P.gold, 2.0, tSamplePt * 0.78, false, false, true);
        drawRing(g, sx, sy, 14, P.gold, {st: 2.6, a: tSamplePt, glow: 12});
        g.tex(`(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.gold}}{y})`, sx - 54, sy - 34, 25, 'formula', {
          a: tSamplePt,
          glow: 8,
        });
        if (tPosProb > 0.008) {
          g.tex(`P(x, y) > 0`, sx + 88, sy + 24, 23, 'formula', {
            color: P.gold,
            a: tPosProb,
            glow: 6,
          });
        }
      }

      // SEG 05..06: Left upward diagonal spine & labels
      if (tLeftSpine > 0.008) {
        const p0x = axL.px(-2.65);
        const p0y = axL.py(-2.45);
        const p1x = mix(p0x, axL.px(2.65), ease(tLeftSpine));
        const p1y = mix(p0y, axL.py(2.45), ease(tLeftSpine));
        g.line([p0x, p0y, p1x, p1y], P.green, 3.4, tLeftSpine * leftStageA * 0.88, true, true, false, 10);
        safeText(g, 'Positive Association', 485, 148, 27, 'anchor', {
          color: P.green,
          a: tLeftSpine * leftStageA,
          weight: 700,
        });
      }
      if (tLeftLarge > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\text{large } Y} \\;\\longleftrightarrow\\; \\textcolor{${P.cyan}}{\\text{large } X}`,
          485,
          792,
          29,
          'formula',
          {a: clamp(tLeftLarge * 1.4) * leftStageA, write: tLeftLarge, glow: 8},
        );
      }

      // SEG 07..08: Right downward diagonal spine & labels
      if (tRightSpine > 0.008) {
        const p0x = axR.px(-2.65);
        const p0y = axR.py(2.45);
        const p1x = mix(p0x, axR.px(2.65), ease(tRightSpine));
        const p1y = mix(p0y, axR.py(-2.45), ease(tRightSpine));
        g.line([p0x, p0y, p1x, p1y], P.coral, 3.4, tRightSpine * rightStageA * 0.88, true, true, false, 10);
        safeText(g, 'Negative Association', 1435, 148, 27, 'anchor', {
          color: P.coral,
          a: tRightSpine * rightStageA,
          weight: 700,
        });
      }
      if (tRightPair1 > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{Y > 0} \\;\\longleftrightarrow\\; \\textcolor{${P.cyan}}{X < 0}`,
          1435,
          778,
          27,
          'formula',
          {a: clamp(tRightPair1 * 1.4) * rightStageA, write: tRightPair1, glow: 6},
        );
      }
      if (tRightPair2 > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{Y < 0} \\;\\longleftrightarrow\\; \\textcolor{${P.cyan}}{X > 0}`,
          1435,
          832,
          27,
          'formula',
          {a: clamp(tRightPair2 * 1.4) * rightStageA, write: tRightPair2, glow: 6},
        );
      }

      // SEG 10: Center synthesis emblem — capturing geometric association in one crisp number
      if (tSingleNum > 0.008) {
        drawRing(g, 960, 468, 44 * ease(tSingleNum), P.gold, {st: 2.8, a: tSingleNum, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{?}`, 960, 468, 40, 'formula', {a: tSingleNum, glow: 12});
        drawCalloutArc(g, [856, 446], [912, 462], {
          bend: -0.22,
          color: P.green,
          st: 2.4,
          a: tSingleNum * 0.9,
          t: tSingleNum,
          glow: 8,
        });
        drawCalloutArc(g, [1064, 446], [1008, 462], {
          bend: 0.22,
          color: P.coral,
          st: 2.4,
          a: tSingleNum * 0.9,
          t: tSingleNum,
          glow: 8,
        });
        safeText(g, 'One Number', 960, 546, 22, 'anchor', {
          color: P.gold,
          a: tSingleNum * 0.94,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s34: Defining Covariance Around the Mean Crosshair
  // frames=3957, speechFrames=3918, holdFrames=0, maxAnimFinish<=3903
  // --------------------------------------------------------------------------
  s34_covariance_definition: (g, b) => {
    const intro = b.intro(0.5);
    const tCovBadge = onAt(b, 280, 62) * offAt(b, 1825, 42); // 318: "the covariance" -> clears before master def
    const tTrialDot = onAt(b, 618, 60); // 618..698: "every single random trial"
    const tQ1 = onAt(b, 770, 58); // 788..848: "was X bigger than usual"
    const tQ1Math = onAt(b, 946, 60); // 946..1028: "X minus E of X positive"
    const tQ2 = onAt(b, 1185, 58); // 1196..1278: "was Y also bigger than usual"
    const tQ2Math = onAt(b, 1350, 60); // 1350..1448: "Y minus E of Y positive"
    const tProdArea = onAt(b, 1549, 64); // 1549..1658: "Multiply those two centered deviations together"
    const tDefSwap = onAt(b, 1856, 78); // 1856..2219: "defines cov(X,Y) as E[(X-E[X])(Y-E[Y])]"
    const tCrosshair = onAt(b, 2368, 76); // 2380..2629: "glowing crosshair through (E[X], E[Y])"
    const tOffsets = onAt(b, 2740, 74); // 2762..3054: "Every sample dot carries horizontal & vertical offset"

    // Rigid cloud + crosshair shift invariance demo (SEG 09)
    const tShiftOut = onAt(b, 3314, 72); // 3314..3394: "shifting X or Y by constants"
    const tShiftBack = onAt(b, 3420, 68); // 3422..3496: "leaves covariance untouched"
    const tInvEq = onAt(b, 3385, 66); // shift-invariance formula
    const tQuadPreview = onAt(b, 3764, 76); // 3790..3870: "pure four quadrant sign geometry" (finishes 3840 <= 3903!)

    // Top Hero Header
    safeText(g, 'Defining Covariance', 960, 60, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT FIRST-QUADRANT SCATTER CLOUD & MEAN CROSSHAIR STAGE ----
    const ax = createAxes2D({
      x0: 155,
      x1: 915,
      y0: 760,
      y1: 168,
      xRange: [0, 9.0],
      yRange: [0, 7.6],
    });

    // Rigid translation offsets during SEG 09 shift-invariance demonstration
    const shiftX = mix(mix(0, 0.95, ease(tShiftOut)), -0.35, ease(tShiftBack));
    const shiftY = mix(mix(0, -0.65, ease(tShiftOut)), 0.25, ease(tShiftBack));
    const muX = 4.35 + shiftX;
    const muY = 3.75 + shiftY;
    const smuX = ax.px(muX);
    const smuY = ax.py(muY);

    // Subtle 4-quadrant preview washes anchored to the mean crosshair (SEG 10)
    if (tQuadPreview > 0.008) {
      drawQuadBand(g, smuX, ax.y1 + 6, ax.x1, smuY, {fill: P.green, fillAlpha: 0.12, a: tQuadPreview});
      drawQuadBand(g, ax.x0, smuY, smuX, ax.y0, {fill: P.green, fillAlpha: 0.12, a: tQuadPreview});
      drawQuadBand(g, ax.x0, ax.y1 + 6, smuX, smuY, {fill: P.coral, fillAlpha: 0.10, a: tQuadPreview});
      drawQuadBand(g, smuX, smuY, ax.x1, ax.y0, {fill: P.coral, fillAlpha: 0.10, a: tQuadPreview});
      g.tex(`\\textcolor{${P.green}}{+}`, ax.x1 - 36, ax.y1 + 36, 28, 'formula', {a: tQuadPreview * 0.9});
      g.tex(`\\textcolor{${P.green}}{+}`, ax.x0 + 36, ax.y0 - 36, 28, 'formula', {a: tQuadPreview * 0.9});
      g.tex(`\\textcolor{${P.coral}}{-}`, ax.x0 + 36, ax.y1 + 36, 28, 'formula', {a: tQuadPreview * 0.9});
      g.tex(`\\textcolor{${P.coral}}{-}`, ax.x1 - 36, ax.y0 - 36, 28, 'formula', {a: tQuadPreview * 0.9});
    }

    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 30, ax.y0, 25, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 30, 25, 'formula', {a: intro * 0.92});

    // Highlighted hero trial dot: index 8 -> outermost top-right (2.75, 2.65) so zero dots touch braces or (X, Y)!
    const heroIdx = 8;
    const hdx = POS_CLOUD[heroIdx][0] * 0.90;
    const hdy = POS_CLOUD[heroIdx][1] * 0.85;
    const heroSx = ax.px(muX + hdx);
    const heroSy = ax.py(muY + hdy);

    // Product area rectangle spanned by (X - E[X]) and (Y - E[Y]) (pure g.poly!)
    if (tProdArea > 0.008) {
      drawQuadBand(g, smuX, heroSy, heroSx, smuY, {
        fill: P.green,
        fill2: P.cyan,
        fillAlpha: 0.17,
        a: tProdArea,
        main: true,
      });
    }

    // Subtle mean reference lines emerge during Q1/Q2, then ignite into full glowing golden crosshair at SEG 07!
    const vRefA = Math.max(tQ1 * 0.45, tCrosshair * 0.92);
    const hRefA = Math.max(tQ2 * 0.45, tCrosshair * 0.92);
    if (vRefA > 0.008) {
      const [vDim, vGlow] = crossfade(tCrosshair);
      if (vDim > 0.01) {
        g.line([smuX, ax.y0, smuX, ax.y1 + 6], P.axis, 1.8, vRefA * vDim, false, false, true);
      }
      if (vGlow > 0.01) {
        g.line([smuX, ax.y0, smuX, ax.y1 + 6], P.gold, 2.6, vRefA * vGlow, false, true, true, 10);
      }
    }
    if (hRefA > 0.008) {
      const [hDim, hGlow] = crossfade(tCrosshair);
      if (hDim > 0.01) {
        g.line([ax.x0, smuY, ax.x1, smuY], P.axis, 1.8, hRefA * hDim, false, false, true);
      }
      if (hGlow > 0.01) {
        g.line([ax.x0, smuY, ax.x1, smuY], P.gold, 2.6, hRefA * hGlow, false, true, true, 10);
      }
    }

    // Additional sample dot offset guides (SEG 08: "Every sample dot carries horizontal & vertical offset")
    if (tOffsets > 0.008) {
      const auxIndices = [16, 12, 2]; // lower-left & mid points cleanly clear of labels
      for (const idx of auxIndices) {
        const [ox, oy] = POS_CLOUD[idx];
        const sx = ax.px(muX + ox * 0.90);
        const sy = ax.py(muY + oy * 0.85);
        g.line([smuX, sy, sx, sy], P.cyan, 1.8, tOffsets * 0.65, false, false, true);
        g.line([sx, smuY, sx, sy], P.gold, 1.8, tOffsets * 0.65, false, false, true);
      }
    }

    // Plot all 24 shifted scatter dots
    for (let i = 0; i < POS_CLOUD.length; i++) {
      const [ox, oy] = POS_CLOUD[i];
      const sx = ax.px(muX + ox * 0.90);
      const sy = ax.py(muY + oy * 0.85);
      const isHero = i === heroIdx;
      const baseA = intro * (isHero ? 1 : mix(0.82, 0.56, tTrialDot * (1 - tOffsets * 0.5)));
      drawGlowDot(g, sx, sy, isHero ? mix(5.8, 7.6, tTrialDot) : 5.4, isHero ? P.green : P.lightCyan, {
        a: baseA,
        glow: isHero ? 13 : 6,
      });
    }

    // Mean crosshair center dot + (E[X], E[Y]) anchor cleanly in open lower-right quadrant!
    if (tCrosshair > 0.008) {
      drawRing(g, smuX, smuY, 13, P.gold, {st: 2.5, a: tCrosshair, glow: 12});
      drawGlowDot(g, smuX, smuY, 5.5, P.white, {a: tCrosshair, glow: 10});
      drawCalloutArc(g, [smuX + 106, smuY + 96], [smuX + 14, smuY + 14], {
        bend: 0.20,
        color: P.gold,
        st: 2.0,
        a: tCrosshair * 0.85,
        t: tCrosshair,
        glow: 6,
      });
      g.tex(`(\\mathbb{E}[X],\\, \\mathbb{E}[Y])`, smuX + 148, smuY + 122, 23, 'formula', {
        color: P.gold,
        a: tCrosshair,
        glow: 6,
      });
    }

    // Hero Trial Dot Ring & Signed Deviation Braces (X - E[X] and Y - E[Y])
    if (tTrialDot > 0.008) {
      drawRing(g, heroSx, heroSy, 14, P.green, {st: 2.6, a: tTrialDot, glow: 12});
      g.tex(`(\\textcolor{${P.cyan}}{X},\\, \\textcolor{${P.gold}}{Y})`, heroSx + 52, heroSy - 26, 24, 'formula', {
        a: tTrialDot,
        glow: 8,
      });
    }
    if (tQ1 > 0.008) {
      // Horizontal offset line & cyan brace from muX to heroX
      g.line([smuX, heroSy, heroSx, heroSy], P.cyan, 2.6, tQ1 * 0.92, false, false, true, 6);
      drawBrace(g, smuX, heroSx, heroSy - 10, {dir: 'up', depth: 14, color: P.cyan, st: 2.2, a: tQ1, glow: 8});
      if (tQ1Math > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X]`, (smuX + heroSx) * 0.5, heroSy - 46, 22, 'formula', {
          color: P.white,
          a: tQ1Math,
          glow: 6,
        });
      }
    }
    if (tQ2 > 0.008) {
      // Vertical offset line & gold brace from muY to heroY
      g.line([heroSx, smuY, heroSx, heroSy], P.gold, 2.6, tQ2 * 0.92, false, false, true, 6);
      drawVerticalBrace(g, heroSx + 10, heroSy, smuY, {side: 'right', depth: 14, color: P.gold, st: 2.2, a: tQ2, glow: 8});
      if (tQ2Math > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y]`, heroSx + 92, (smuY + heroSy) * 0.5, 22, 'formula', {
          color: P.white,
          a: tQ2Math,
          glow: 6,
        });
      }
    }

    // ---- RIGHT MATHEMATICAL DERIVATION LEDGER (x in [1030..1860], ZERO boxes!) ----
    const rx = 1435;
    if (tCovBadge > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\mathrm{cov}(X, Y)}`, rx, 166, 36, 'formula', {
        a: clamp(tCovBadge * 1.4),
        write: onAt(b, 280, 62),
        glow: 10,
      });
    }

    // Tsitsiklis's two plain questions (y = 232 and y = 362)
    if (tQ1 > 0.008) {
      g.tex(`\\text{1. Is } \\textcolor{${P.cyan}}{X} \\text{ bigger than usual?}`, 1060, 232, 24, 'anchor', {
        color: P.lightCyan,
        a: tQ1,
        align: 'left',
      });
    }
    if (tQ1Math > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X] \\;>\\; 0\\,?`,
        1105,
        286,
        29,
        'formula',
        {color: P.white, align: 'left', a: clamp(tQ1Math * 1.4), write: tQ1Math, glow: 6},
      );
    }

    if (tQ2 > 0.008) {
      g.tex(`\\text{2. Is } \\textcolor{${P.gold}}{Y} \\text{ bigger than usual?}`, 1060, 362, 24, 'anchor', {
        color: P.gold,
        a: tQ2,
        align: 'left',
      });
    }
    if (tQ2Math > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y] \\;>\\; 0\\,?`,
        1105,
        416,
        29,
        'formula',
        {color: P.white, align: 'left', a: clamp(tQ2Math * 1.4), write: tQ2Math, glow: 6},
      );
    }

    // Product -> Formal Definition Lock via strict phaseSwap at y = 532
    const [prodOut, defIn] = phaseSwap(tDefSwap);
    if (tProdArea > 0.008 && prodOut > 0.008) {
      g.tex(
        `\\big(\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X]\\big)\\big(\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y]\\big)`,
        rx,
        532,
        34,
        'formula',
        {color: P.white, a: clamp(tProdArea * 1.4) * prodOut, write: tProdArea, glow: 8},
      );
    }
    if (defIn > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathrm{cov}(X, Y)} = \\mathbb{E}\\!\\Big[\\big(\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X]\\big)\\big(\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y]\\big)\\Big]`,
        rx,
        532,
        31,
        'formula',
        {color: P.white, a: defIn, glow: 12},
      );
    }

    // Shift-invariance equation (SEG 09, y = 660)
    if (tInvEq > 0.008) {
      g.tex(
        `\\mathrm{cov}(X + c,\\, Y + d) \\;=\\; \\textcolor{${P.green}}{\\mathrm{cov}(X, Y)}`,
        rx,
        660,
        30,
        'formula',
        {color: P.white, a: clamp(tInvEq * 1.4), write: tInvEq, glow: 8},
      );
    }

    // Bridge anchor to s35 (SEG 10, y = 768 << 885)
    if (tQuadPreview > 0.008) {
      safeText(g, 'Shift-Invariant · Four-Quadrant Signs', rx, 768, 24, 'anchor', {
        color: P.gold,
        a: tQuadPreview,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s35: Zero-Mean Four-Quadrant Sign Geometry
  // frames=3643, speechFrames=3604, holdFrames=0, maxAnimFinish<=3589
  // --------------------------------------------------------------------------
  s35_zero_mean_quadrant_signs: (g, b) => {
    const intro = b.intro(0.5);
    const tZeroMean = onAt(b, 115, 64); // 121..204: "both X and Y have zero mean"
    const tOriginLock = onAt(b, 270, 68); // 270..360: "mean crosshair locks onto the origin"
    const tCovRaw = onAt(b, 430, 56); // 430..497: "reducing cov(X, Y)"
    const tCovSwap = onAt(b, 556, 68); // 566..635: "cleanly to E[XY]"
    const tSignHdr = onAt(b, 811, 56); // 811..956: "sign of the product x times y"

    // Quadrant sign washes (SEG 04..06)
    const tQ1 = onAt(b, 1026, 72); // 1026..1176: "Quadrant One positive times positive is positive"
    const tQ3 = onAt(b, 1243, 72); // 1243..1391: "Quadrant Three negative times negative is positive"
    const tQ2 = onAt(b, 1481, 68); // 1481..1502: "Quadrants Two"
    const tQ4 = onAt(b, 1529, 68); // 1529..1757: "and Four ... negative"

    // Drop upward cloud & positive tug-of-war (SEG 07..09)
    const tCloudIn = onAt(b, 1836, 86); // 1836..2014: "Drop our upward sloping scatter cloud"
    const tPosBoost = onAt(b, 2168, 68); // 2168..2396: "Most dots sit inside positive Q1 and Q3"
    const tGaugeIn = onAt(b, 2280, 62); // tug-of-war balance bar enters
    const tPosWin = onAt(b, 2585, 76); // 2585..2768: "positive products win cleanly -> cov > 0"

    // Morph to downward cloud & negative tug-of-war (SEG 10)
    const tSwapCloud = onAt(b, 2866, 92); // 2866..3035: "Swap in our downward cloud ... Q2 & Q4 dominate"
    const tNegSwap = onAt(b, 3076, 72); // 3076..3169: "pulling cov(X, Y) negative"

    // Final paired interpretation (SEG 11)
    const tSumPos = onAt(b, 3278, 56); // 3278..3392: "positive covariance signals co-movement together"
    const tSumNeg = onAt(b, 3473, 56); // 3473..3576: "negative covariance signals opposing movement" (finishes 3529 <= 3589!)

    // Top Hero Header
    safeText(g, 'Zero-Mean Four-Quadrant Sign Geometry', 960, 60, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT FOUR-QUADRANT SIGN STAGE ----
    const ax = createAxes2D({
      x0: 145,
      x1: 945,
      y0: 810,
      y1: 158,
      xRange: [-3.7, 3.7],
      yRange: [-3.3, 3.3],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);

    // Quadrant tint intensities smoothly react to active cloud dominance
    const posDomBoost = mix(0, 0.08, tPosBoost) * (1 - ease(tSwapCloud));
    const negDomBoost = mix(0, 0.09, ease(tSwapCloud));

    if (tQ1 > 0.008) {
      drawQuadBand(g, ox, ax.y1, ax.x1, oy, {
        fill: P.green,
        fillAlpha: 0.13 + posDomBoost,
        a: tQ1,
      });
      g.tex(`\\text{I}:\\; (+)(+) = \\textcolor{${P.green}}{+}`, ax.x1 - 110, ax.y1 + 32, 23, 'formula', {
        color: P.white,
        a: tQ1 * 0.94,
        glow: 6,
      });
    }
    if (tQ3 > 0.008) {
      drawQuadBand(g, ax.x0, oy, ox, ax.y0, {
        fill: P.green,
        fillAlpha: 0.13 + posDomBoost,
        a: tQ3,
      });
      g.tex(`\\text{III}:\\; (-)(-) = \\textcolor{${P.green}}{+}`, ax.x0 + 118, ax.y0 - 30, 23, 'formula', {
        color: P.white,
        a: tQ3 * 0.94,
        glow: 6,
      });
    }
    if (tQ2 > 0.008) {
      drawQuadBand(g, ax.x0, ax.y1, ox, oy, {
        fill: P.coral,
        fillAlpha: 0.12 + negDomBoost,
        a: tQ2,
      });
      g.tex(`\\text{II}:\\; (-)(+) = \\textcolor{${P.coral}}{-}`, ax.x0 + 114, ax.y1 + 32, 23, 'formula', {
        color: P.white,
        a: tQ2 * 0.94,
        glow: 6,
      });
    }
    if (tQ4 > 0.008) {
      drawQuadBand(g, ox, oy, ax.x1, ax.y0, {
        fill: P.coral,
        fillAlpha: 0.12 + negDomBoost,
        a: tQ4,
      });
      g.tex(`\\text{IV}:\\; (+)(-) = \\textcolor{${P.coral}}{-}`, ax.x1 - 114, ax.y0 - 30, 23, 'formula', {
        color: P.white,
        a: tQ4 * 0.94,
        glow: 6,
      });
    }

    // Crisp origin-centered axes + locked origin glow ring
    drawOriginAxes(g, ax, {a: intro * 0.92, labelSize: 25});
    if (tOriginLock > 0.008) {
      drawRing(g, ox, oy, 12, P.gold, {st: 2.4, a: tOriginLock * 0.9, glow: 10});
      drawGlowDot(g, ox, oy, 4.5, P.gold, {a: tOriginLock, glow: 8});
    }

    // Live morphing scatter cloud (POS_CLOUD -> NEG_CLOUD) with smooth dual-layer color crossfade!
    if (tCloudIn > 0.008) {
      const m = ease(tSwapCloud);
      for (let i = 0; i < POS_CLOUD.length; i++) {
        const ptA = ease(clamp(tCloudIn * 1.45 - (i / POS_CLOUD.length) * 0.45));
        if (ptA <= 0.008) continue;
        const [x0, y0] = POS_CLOUD[i];
        const [x1, y1] = NEG_CLOUD[i];
        const cx = mix(x0, x1, m);
        const cy = mix(y0, y1, m);
        const sx = ax.px(cx);
        const sy = ax.py(cy);
        // Smooth sign fraction based on product cx * cy so color never snaps across axis!
        const prod = cx * cy;
        const posFrac = clamp((prod + 0.35) / 0.70);
        const [negA, posA] = crossfade(posFrac);
        const r = mix(5.4, 7.2, Math.abs(prod) / (Math.abs(prod) + 0.8));
        if (negA > 0.01) {
          drawGlowDot(g, sx, sy, r, P.coral, {a: ptA * negA, glow: 10});
        }
        if (posA > 0.01) {
          drawGlowDot(g, sx, sy, r, P.green, {a: ptA * posA, glow: 10});
        }
      }
    }

    // ---- RIGHT ALGEBRA & SIGNED TUG-OF-WAR GAUGE (x = 1445) ----
    const rx = 1445;

    if (tZeroMean > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathbb{E}[X]} = 0, \\qquad \\textcolor{${P.gold}}{\\mathbb{E}[Y]} = 0`,
        rx,
        196,
        32,
        'formula',
        {color: P.white, a: clamp(tZeroMean * 1.4), write: tZeroMean, glow: 8},
      );
    }

    // cov(X, Y) = E[(X-0)(Y-0)] -> phaseSwap -> cov(X, Y) = E[XY]
    const [rawOut, simpIn] = phaseSwap(tCovSwap);
    if (tCovRaw > 0.008 && rawOut > 0.008) {
      g.tex(
        `\\mathrm{cov}(X, Y) = \\mathbb{E}\\big[(X - 0)(Y - 0)\\big]`,
        rx,
        296,
        31,
        'formula',
        {color: P.gloss, a: clamp(tCovRaw * 1.4) * rawOut, write: tCovRaw, glow: 6},
      );
    }
    if (simpIn > 0.008) {
      g.tex(
        `\\mathrm{cov}(X, Y) \\;=\\; \\mathbb{E}\\big[\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{Y}\\big]`,
        rx,
        296,
        38,
        'formula',
        {color: P.white, a: simpIn, glow: 12},
      );
    }

    if (tSignHdr > 0.008) {
      safeText(g, 'Quadrant Sign Balance', rx, 408, 25, 'anchor', {
        color: P.gloss,
        a: tSignHdr * 0.92,
        weight: 700,
      });
    }

    // Live Tug-of-War Covariance Balance Gauge (y = 508)
    if (tGaugeIn > 0.008) {
      const gaugeVal = mix(mix(0.32, 0.82, ease(tPosWin)), -0.82, ease(tSwapCloud));
      drawSignedGauge(g, rx, 508, 285, gaugeVal, {a: tGaugeIn});
    }

    // Dominant sign result via strict phaseSwap at y = 626
    const [posOut, negIn] = phaseSwap(tNegSwap);
    if (tPosWin > 0.008 && posOut > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathrm{cov}(X, Y) > 0}`,
        rx,
        626,
        38,
        'formula',
        {a: clamp(tPosWin * 1.4) * posOut, write: tPosWin, glow: 12},
      );
    }
    if (negIn > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\mathrm{cov}(X, Y) < 0}`,
        rx,
        626,
        38,
        'formula',
        {a: negIn, glow: 12},
      );
    }

    // Final paired directional meanings (SEG 11, y = 738 & y = 804 << 885)
    if (tSumPos > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathrm{cov} > 0} \\;:\\; \\text{co-movement together}`,
        rx,
        738,
        27,
        'formula',
        {color: P.white, a: clamp(tSumPos * 1.4), write: tSumPos, glow: 6},
      );
    }
    if (tSumNeg > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\mathrm{cov} < 0} \\;:\\; \\text{opposing movement}`,
        rx,
        804,
        27,
        'formula',
        {color: P.white, a: clamp(tSumNeg * 1.4), write: tSumNeg, glow: 6},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s36: Self-Covariance, Computational Shortcut, and Linearity
  // frames=3492, speechFrames=3453, holdFrames=0, maxAnimFinish<=3438
  // --------------------------------------------------------------------------
  s36_covariance_properties_shortcut: (g, b) => {
    const intro = b.intro(0.5);

    // Pillar 1: cov(X, X) = var(X) (SEG 02..03)
    const tP1GeoIn = onAt(b, 320, 64); // 336..449: "covariance of X with itself"
    const tP1Ask = onAt(b, 360, 56);
    const tCollapse = onAt(b, 565, 92); // 565..604: "Setting Y equals X" -> cloud collapses onto y = x!
    const tP1Swap = onAt(b, 641, 64); // 641..778: "yields E[(X - E[X])^2]"
    const tP1Var = onAt(b, 844, 58); // 844..894: "which is simply var(X)"
    const tP1GeoOut = offAt(b, 1265, 46); // cleanly exits at 1311 < 1324!

    // Pillar 2: Computational shortcut E[XY] - E[X]E[Y] (SEG 04..07)
    const tVarRecall = onAt(b, 1074, 68); // 1074..1255: "fast variance shortcut E[X^2] - (E[X])^2"
    const tP2GeoIn = onAt(b, 1324, 72); // 1324..1436: "Expanding the centered product"
    const tP2Exp = onAt(b, 1710, 72); // 1710..1768: "linearity of expectation" -> cancel -muX muY & +muX muY
    const tP2Spark = onAt(b, 1765, 58); // transient cancel spark
    const tP2Short = onAt(b, 1841, 76); // 1841..2134: "cov(X, Y) = E[XY] - E[X]E[Y]"
    const tP2Glow = onAt(b, 2260, 58); // 2281..2395: "saves precious algebra"
    const tP2GeoOut = offAt(b, 2430, 42); // exits 2472 < 2480!

    // Pillar 3: Symmetry, Shift-Invariance & Bilinearity (SEG 08..10)
    const tP3Sym = onAt(b, 2496, 56); // 2496..2548: "symmetry and bilinearity"
    const tP3GeoIn = onAt(b, 2505, 64); // left scatter scaling demo enters
    const tP3Scale = onAt(b, 2735, 104); // 2735..2828: "Scaling X pulls constants straight outside"
    const tP3Eq = onAt(b, 2899, 76); // 2899..3136: "cov(aX + b, Y) = a cov(X, Y)"
    const tP3Dist = onAt(b, 3233, 72); // 3233..3301: "distributes across sums" (finishes 3305 <= 3438!)

    // Top Hero Header
    safeText(g, 'Algebraic Toolkit for Covariance', 960, 60, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT LIVING VISUALIZATION STAGE (x in [120..875], swaps cleanly across 3 pillars!) ----

    // Stage 1: Diagonal Collapse Y = X turning (X - E[X])(Y - E[Y]) into squares (X - E[X])^2
    const aGeo1 = tP1GeoIn * tP1GeoOut;
    if (aGeo1 > 0.008) {
      const ax1 = createAxes2D({
        x0: 155,
        x1: 815,
        y0: 778,
        y1: 248,
        xRange: [-3.4, 3.4],
        yRange: [-3.4, 3.4],
      });
      drawOriginAxes(g, ax1, {a: aGeo1 * 0.9, labelSize: 24});
      // Dashed 45-degree diagonal y = x (arrow=false!)
      g.line([ax1.px(-3.1), ax1.py(-3.1), ax1.px(3.1), ax1.py(3.1)], P.cyan, 2.2, aGeo1 * 0.72, false, false, true, 6);
      g.tex(`\\textcolor{${P.cyan}}{y = x}`, ax1.px(2.55), ax1.py(2.98), 24, 'formula', {a: aGeo1 * 0.9});

      const u = ease(tCollapse);
      // Squared deviation patch for hero point (2.20, 2.35) -> collapses onto exact square (2.20, 2.20)!
      const hx = POS_CLOUD[6][0];
      const hy = mix(POS_CLOUD[6][1], hx, u);
      const ox = ax1.px(0);
      const oy = ax1.py(0);
      const hsx = ax1.px(hx);
      const hsy = ax1.py(hy);
      drawQuadBand(g, ox, hsy, hsx, oy, {
        fill: P.cyan,
        fillAlpha: mix(0.10, 0.24, u),
        line: P.cyan,
        st: 2.0,
        a: aGeo1 * clamp(0.4 + 0.6 * u),
        glow: 8,
      });
      if (u > 0.45) {
        const sqA = ease((u - 0.45) / 0.55) * aGeo1;
        g.tex(
          `(X - \\mathbb{E}[X])^2`,
          ox + (hsx - ox) * 0.44,
          hsy + (oy - hsy) * 0.24,
          21,
          'formula',
          {
            color: P.white,
            a: sqA,
            glow: 6,
          },
        );
      }

      // Morphing cloud points gliding onto y = x
      for (let i = 0; i < POS_CLOUD.length; i++) {
        const [px, py] = POS_CLOUD[i];
        const curY = mix(py, px, u);
        drawGlowDot(g, ax1.px(px), ax1.py(curY), 5.8, P.cyan, {a: aGeo1 * 0.92, glow: 8});
      }
      g.tex(`\\text{Collapse onto Diagonal } \\textcolor{${P.cyan}}{Y = X}`, 485, 148, 24, 'anchor', {
        color: P.lightCyan,
        a: aGeo1 * 0.92,
      });
    }

    // Stage 2: 2x2 Bilinear Expansion Table (NO g.rect(), pure hairline dividers + g.poly washes!)
    const aGeo2 = tP2GeoIn * tP2GeoOut;
    if (aGeo2 > 0.008) {
      const gx0 = 235;
      const gxm = 515;
      const gx1 = 795;
      const gy0 = 275;
      const gym = 495;
      const gy1 = 715;

      safeText(g, 'Expanding the Centered Product', 515, 168, 24, 'anchor', {
        color: P.gold,
        a: aGeo2 * 0.92,
        weight: 700,
      });

      // Row & column headers
      g.tex(`\\textcolor{${P.cyan}}{X}`, 175, (gy0 + gym) * 0.5, 30, 'formula', {a: aGeo2});
      g.tex(`-\\mu_X`, 175, (gym + gy1) * 0.5, 28, 'formula', {color: P.gloss, a: aGeo2});
      g.tex(`\\textcolor{${P.gold}}{Y}`, (gx0 + gxm) * 0.5, 236, 30, 'formula', {a: aGeo2});
      g.tex(`-\\mu_Y`, (gxm + gx1) * 0.5, 236, 28, 'formula', {color: P.gloss, a: aGeo2});

      // Cell washes (pure g.poly)
      const cancelFade = 1 - 0.68 * ease(tP2Exp);
      drawQuadBand(g, gx0 + 6, gy0 + 6, gxm - 6, gym - 6, {fill: P.green, fillAlpha: 0.16, a: aGeo2});
      drawQuadBand(g, gxm + 6, gy0 + 6, gx1 - 6, gym - 6, {fill: P.coral, fillAlpha: 0.15, a: aGeo2});
      drawQuadBand(g, gx0 + 6, gym + 6, gxm - 6, gy1 - 6, {fill: P.coral, fillAlpha: 0.14 * cancelFade, a: aGeo2});
      drawQuadBand(g, gxm + 6, gym + 6, gx1 - 6, gy1 - 6, {fill: P.gold, fillAlpha: 0.14 * cancelFade, a: aGeo2});

      // Crisp cross hairline dividers
      g.line([gxm, gy0, gxm, gy1], P.gloss, 2.0, aGeo2 * 0.72);
      g.line([gx0, gym, gx1, gym], P.gloss, 2.0, aGeo2 * 0.72);

      // Cell formulas: raw terms -> phaseSwap -> expected values after linearity!
      const [rawC, expC] = phaseSwap(tP2Exp);
      const c1x = (gx0 + gxm) * 0.5;
      const c2x = (gxm + gx1) * 0.5;
      const r1y = (gy0 + gym) * 0.5;
      const r2y = (gym + gy1) * 0.5;

      if (rawC > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{Y}`, c1x, r1y, 32, 'formula', {a: aGeo2 * rawC});
        g.tex(`-\\textcolor{${P.cyan}}{X}\\mu_Y`, c2x, r1y, 30, 'formula', {color: P.coral, a: aGeo2 * rawC});
        g.tex(`-\\mu_X \\textcolor{${P.gold}}{Y}`, c1x, r2y, 30, 'formula', {color: P.coral, a: aGeo2 * rawC});
        g.tex(`+\\mu_X \\mu_Y`, c2x, r2y, 30, 'formula', {color: P.gold, a: aGeo2 * rawC});
      }
      if (expC > 0.008) {
        g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{Y}]`, c1x, r1y, 32, 'formula', {
          color: P.white,
          a: aGeo2 * expC,
          glow: 8,
        });
        g.tex(`-\\mu_X\\mu_Y`, c2x, r1y, 30, 'formula', {color: P.coral, a: aGeo2 * expC, glow: 6});
        // Canceling bottom pair (-muX muY and +muX muY)
        g.tex(`-\\mu_X\\mu_Y`, c1x, r2y, 28, 'formula', {color: P.gloss, a: aGeo2 * expC * 0.45});
        g.tex(`+\\mu_X\\mu_Y`, c2x, r2y, 28, 'formula', {color: P.gloss, a: aGeo2 * expC * 0.45});
        g.line([c1x - 56, r2y + 18, c1x + 56, r2y - 18], P.gold, 2.4, aGeo2 * expC * 0.85, false, false, false, 6);
        g.line([c2x - 56, r2y + 18, c2x + 56, r2y - 18], P.gold, 2.4, aGeo2 * expC * 0.85, false, false, false, 6);
        drawCancelSpark(g, c1x, r2y, tP2Spark, P.gold, aGeo2);
        drawCancelSpark(g, c2x, r2y, tP2Spark, P.gold, aGeo2);
      }
      g.tex(`\\mu_X = \\mathbb{E}[X],\\quad \\mu_Y = \\mathbb{E}[Y]`, 515, 774, 23, 'formula', {
        color: P.gloss,
        a: aGeo2 * 0.85,
      });
    }

    // Stage 3: Live Linear Scaling aX + b on Scatter Cloud (SEG 08..10)
    if (tP3GeoIn > 0.008) {
      const ax3 = createAxes2D({
        x0: 145,
        x1: 845,
        y0: 778,
        y1: 248,
        xRange: [-5.6, 5.6],
        yRange: [-3.6, 3.6],
      });
      drawOriginAxes(g, ax3, {a: tP3GeoIn * 0.9, labelSize: 24});

      const scaleA = mix(1.0, 1.65, ease(tP3Scale));
      const shiftB = mix(0.0, 0.75, ease(tP3Scale));
      const smuX = ax3.px(shiftB);
      const smuY = ax3.py(0);

      // Tracking vertical mean line x = b (dashed, arrow=false!)
      g.line([smuX, ax3.y0, smuX, ax3.y1 + 8], P.gold, 2.2, tP3GeoIn * 0.8, false, false, true, 6);
      if (tP3Scale > 0.15) {
        const sbA = ease((tP3Scale - 0.15) / 0.85) * tP3GeoIn;
        g.tex(`\\textcolor{${P.gold}}{b}`, smuX, ax3.y0 + 24, 23, 'formula', {a: sbA, glow: 6});
      }

      // Scaled scatter cloud (aX + b, Y)
      for (let i = 0; i < POS_CLOUD.length; i++) {
        const [px, py] = POS_CLOUD[i];
        const sx = ax3.px(scaleA * px + shiftB);
        const sy = ax3.py(py);
        const isHero = i === 6;
        drawGlowDot(g, sx, sy, isHero ? 7.2 : 5.5, isHero ? P.gold : P.cyan, {
          a: tP3GeoIn * (isHero ? 1 : 0.82),
          glow: isHero ? 12 : 6,
        });
      }

      // Hero deviation brace visibly stretching by factor `a`
      const hx = ax3.px(scaleA * POS_CLOUD[6][0] + shiftB);
      const hy = ax3.py(POS_CLOUD[6][1]);
      g.line([smuX, hy, hx, hy], P.gold, 2.4, tP3GeoIn * 0.9, false, false, true);
      drawBrace(g, smuX, hx, hy - 10, {dir: 'up', depth: 14, color: P.gold, st: 2.2, a: tP3GeoIn, glow: 8});
      const [origLblA, scaledLblA] = phaseSwap(tP3Scale);
      if (origLblA > 0.008) {
        g.tex(`X - \\mu_X`, (smuX + hx) * 0.5, hy - 44, 22, 'formula', {color: P.cyan, a: tP3GeoIn * origLblA});
      }
      if (scaledLblA > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{a}(X - \\mu_X)`, (smuX + hx) * 0.5, hy - 44, 23, 'formula', {
          color: P.white,
          a: tP3GeoIn * scaledLblA,
          glow: 8,
        });
      }
      g.tex(`\\text{Scale } \\textcolor{${P.gold}}{a}\\,\\textcolor{${P.cyan}}{X} + b`, 495, 148, 24, 'anchor', {
        color: P.gold,
        a: tP3GeoIn * 0.92,
      });
    }

    // ---- RIGHT THREE ALGEBRAIC PILLARS (x in [960..1860], ZERO boxes!) ----
    const rx = 1410;
    const barX = 965;

    // Pillar 1 Accent + Equations (y = 198..272)
    if (tP1Ask > 0.008) {
      g.line([barX, 168, barX, 294], P.cyan, 3.6, tP1Ask * 0.9, false, true, false, 8);
      const [askOut, proofIn] = phaseSwap(tP1Swap);
      if (askOut > 0.008) {
        g.tex(`\\mathrm{cov}(\\textcolor{${P.cyan}}{X},\\, \\textcolor{${P.cyan}}{X}) \\;=\\; ?`, rx, 206, 35, 'formula', {
          color: P.white,
          a: clamp(tP1Ask * 1.4) * askOut,
          write: tP1Ask,
          glow: 8,
        });
      }
      if (proofIn > 0.008) {
        g.tex(
          `\\mathrm{cov}(X, X) = \\mathbb{E}\\!\\big[(X - \\mathbb{E}[X])^2\\big]`,
          rx,
          198,
          31,
          'formula',
          {color: P.white, a: proofIn, glow: 8},
        );
      }
      if (tP1Var > 0.008) {
        g.tex(
          `\\Longrightarrow\\; \\mathrm{cov}(X, X) \\;=\\; \\textcolor{${P.cyan}}{\\mathrm{var}(X)}`,
          rx,
          266,
          33,
          'formula',
          {color: P.white, a: clamp(tP1Var * 1.4), write: tP1Var, glow: 10},
        );
      }
    }

    // Pillar 2 Accent + Variance Parallel & Shortcut (y = 384..518)
    if (tVarRecall > 0.008) {
      g.line([barX, 360, barX, 526], P.gold, 3.6, tVarRecall * 0.9, false, true, false, 8);
      g.tex(
        `\\mathrm{var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2`,
        rx,
        390,
        27,
        'formula',
        {color: P.gloss, a: clamp(tVarRecall * 1.4), write: tVarRecall},
      );
    }
    if (tP2Short > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathrm{cov}(X, Y)} \\;=\\; \\mathbb{E}[\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{Y}] - \\mathbb{E}[\\textcolor{${P.cyan}}{X}]\\,\\mathbb{E}[\\textcolor{${P.gold}}{Y}]`,
        rx,
        472,
        33,
        'formula',
        {color: P.white, a: clamp(tP2Short * 1.4), write: tP2Short, glow: mix(8, 15, tP2Glow)},
      );
      if (tP2Glow > 0.008) {
        const uLen = 360 * ease(tP2Glow);
        g.line([rx - uLen, 514, rx + uLen, 514], P.green, 2.6, tP2Glow * 0.85, false, false, false, 10);
      }
    }

    // Pillar 3 Accent + Symmetry, Linear Scaling & Additivity (y = 612..804)
    if (tP3Sym > 0.008) {
      g.line([barX, 588, barX, 818], P.green, 3.6, tP3Sym * 0.9, false, true, false, 8);
      g.tex(
        `\\mathrm{cov}(X, Y) \\;=\\; \\mathrm{cov}(Y, X)`,
        rx,
        616,
        28,
        'formula',
        {color: P.gloss, a: clamp(tP3Sym * 1.4), write: tP3Sym},
      );
    }
    if (tP3Eq > 0.008) {
      g.tex(
        `\\mathrm{cov}(\\textcolor{${P.gold}}{a}\\textcolor{${P.cyan}}{X} + b,\\, Y) \\;=\\; \\textcolor{${P.gold}}{a}\\,\\mathrm{cov}(\\textcolor{${P.cyan}}{X},\\, Y)`,
        rx,
        698,
        32,
        'formula',
        {color: P.white, a: clamp(tP3Eq * 1.4), write: tP3Eq, glow: 10},
      );
    }
    if (tP3Dist > 0.008) {
      g.tex(
        `\\mathrm{cov}(X_1 + X_2,\\, Y) = \\mathrm{cov}(X_1, Y) + \\mathrm{cov}(X_2, Y)`,
        rx,
        782,
        27,
        'formula',
        {color: P.lightCyan, a: clamp(tP3Dist * 1.4), write: tP3Dist, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s37: Variance of a Sum of Correlated Variables + Tsitsiklis Slide-Typo Catch
  // frames=4268, speechFrames=4229, holdFrames=0, maxAnimFinish<=4214
  // --------------------------------------------------------------------------
  s37_variance_of_sum_dependent: (g, b) => {
    const intro = b.intro(0.5);
    const tIndep = onAt(b, 359, 68); // 359..599: "For independent variables var(sum) = sum var"
    const tDepCross = onAt(b, 731, 62); // 731..894: "dependent -> cross covariances enter"
    const tLeadExit = offAt(b, 1020, 44); // cleanly clears intro top-center before WLOG + split layout!
    const tWlog = onAt(b, 1093, 62); // 1093..1212: "WLOG center every X_i to zero mean"
    const tSumSq = onAt(b, 1435, 72); // 1435..1716: "var(X1+...+Xn) = E[(sum X_i)^2]"
    const tGridIn = onAt(b, 1780, 96); // 1780..2066: "Expand that square across an n by n grid"
    const tDiag = onAt(b, 2123, 76); // 2123..2236: "Main diagonal terms X_i^2"
    const tDiagEq = onAt(b, 2317, 64); // 2317..2448: "sum of variances var(X_i)"
    const tOffDiag = onAt(b, 2504, 82); // 2504..2634: "Off-diagonal terms i != j"
    const tOffEq = onAt(b, 2688, 64); // 2688..2818: "cov(X_i, X_j)"

    // Famous Tsitsiklis live slide-typo catch! (SEG 09)
    const tTypoIn = onAt(b, 2928, 56); // 2928..2999: "Tsitsiklis catches a slide typo"
    const tTypoSlash = onAt(b, 3053, 52); // 3053..3139: "drop any extra factor of two"
    const tTypoClean = onAt(b, 3172, 68); // 3174..3271: "before the sum over i != j" -> clean master law!

    // Ordered (i,j) & (j,i) pair symmetry vs unordered 2 * sum_{i<j} (SEG 10)
    const tPairArc = onAt(b, 3348, 68); // 3348..3508: "Ordered pairs (i,j) and (j,i) already count twice"
    const tUnordered = onAt(b, 3560, 68); // 3560..3738: "two belongs only on unordered pairs i < j"

    // Two-variable special case (SEG 11)
    const tTwoVar = onAt(b, 3850, 78); // 3884..4200: "var(X+Y) = var(X) + var(Y) + 2 cov(X,Y)" (finishes 3928 <= 4214!)

    // Top Hero Header
    safeText(g, 'Variance of a Sum of Correlated Variables', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- PHASE 1: INDEPENDENT RECALL -> DEPENDENT CROSS-TERM BRIDGE (SEG 01..03) ----
    const aLead = tIndep * tLeadExit;
    if (aLead > 0.008) {
      g.tex(
        `\\text{Independent:}\\quad \\mathrm{var}\\!\\left(\\sum_{i=1}^n X_i\\right) \\;=\\; \\sum_{i=1}^n \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)}`,
        960,
        385,
        38,
        'formula',
        {color: P.white, a: clamp(tIndep * 1.4) * tLeadExit, write: tIndep, glow: 10},
      );
      if (tDepCross > 0.008) {
        g.tex(
          `\\text{Dependent:}\\quad \\mathrm{var}\\!\\left(\\sum_{i=1}^n X_i\\right) \\;=\\; \\sum_{i=1}^n \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)} \\;+\\; \\textcolor{${P.gold}}{\\text{cross covariances}}`,
          960,
          505,
          36,
          'formula',
          {color: P.white, a: clamp(tDepCross * 1.4) * tLeadExit, write: tDepCross, glow: 10},
        );
      }
    }

    // ---- PHASE 2: LEFT n x n PRODUCT MATRIX EXPANSION (x in [120..810], y in [150..810]) ----
    if (tWlog > 0.008) {
      g.tex(
        `\\text{WLOG: }\\; \\mathbb{E}[X_i] = 0 \\quad (i = 1, \\dots, n)`,
        475,
        156,
        26,
        'formula',
        {color: P.gloss, a: clamp(tWlog * 1.4), write: tWlog},
      );
    }

    if (tGridIn > 0.008) {
      const gx0 = 212;
      const gy0 = 278;
      const cw = 136;
      const ch = 114;
      const nCells = 4;
      const gx1 = gx0 + nCells * cw; // 756
      const gy1 = gy0 + nCells * ch; // 734
      const labels = ['X_1', 'X_2', '\\cdots', 'X_n'] as const;

      // Row and column headers
      for (let k = 0; k < nCells; k++) {
        const cx = gx0 + (k + 0.5) * cw;
        const cy = gy0 + (k + 0.5) * ch;
        const isDots = k === 2;
        g.tex(isDots ? '\\cdots' : labels[k], cx, gy0 - 34, 25, 'formula', {
          color: P.lightCyan,
          a: tGridIn * 0.94,
        });
        g.tex(isDots ? '\\vdots' : labels[k], gx0 - 44, cy, 25, 'formula', {
          color: P.lightCyan,
          a: tGridIn * 0.94,
        });
      }

      // Shaded cells (pure g.poly, ZERO g.rect()!)
      for (let r = 0; r < nCells; r++) {
        for (let c = 0; c < nCells; c++) {
          const cellProg = ease(clamp(tGridIn * 1.5 - ((r + c) / 6) * 0.45));
          if (cellProg <= 0.008) continue;
          const xL = gx0 + c * cw + 4;
          const yT = gy0 + r * ch + 4;
          const xR = gx0 + (c + 1) * cw - 4;
          const yB = gy0 + (r + 1) * ch - 4;
          const isDiag = r === c;
          const isTwoBlock = r < 2 && c < 2;

          // Base dark sheen
          drawQuadBand(g, xL, yT, xR, yB, {
            fill: P.axis,
            fillAlpha: 0.08,
            a: cellProg,
          });
          // Main diagonal cyan glow (SEG 07)
          if (isDiag && tDiag > 0.008) {
            drawQuadBand(g, xL, yT, xR, yB, {
              fill: P.cyan,
              fillAlpha: mix(0.24, 0.34, isTwoBlock ? tTwoVar : 0),
              line: P.cyan,
              st: 2.0,
              a: cellProg * tDiag,
              glow: 8,
            });
          }
          // Off-diagonal gold glow (SEG 08)
          if (!isDiag && tOffDiag > 0.008) {
            const isMirrorPair = (r === 0 && c === 1) || (r === 1 && c === 0);
            drawQuadBand(g, xL, yT, xR, yB, {
              fill: P.gold,
              fillAlpha: isMirrorPair ? mix(0.18, 0.32, Math.max(tPairArc, tTwoVar)) : 0.16,
              line: P.gold,
              st: isMirrorPair ? mix(1.4, 2.4, tPairArc) : 1.4,
              a: cellProg * tOffDiag,
              glow: isMirrorPair ? mix(4, 10, tPairArc) : 4,
            });
          }

          // Cell product LaTeX
          const cx = (xL + xR) * 0.5;
          const cy = (yT + yB) * 0.5;
          let expr = '';
          if (r === 2 && c === 2) expr = '\\ddots';
          else if (r === 2) expr = '\\vdots';
          else if (c === 2) expr = '\\cdots';
          else if (r === c) expr = r === 0 ? 'X_1^2' : r === 1 ? 'X_2^2' : 'X_n^2';
          else {
            const ri = r === 0 ? '1' : r === 1 ? '2' : 'n';
            const cj = c === 0 ? '1' : c === 1 ? '2' : 'n';
            expr = `X_${ri}X_${cj}`;
          }
          const [glossA, whiteA] = crossfade(isDiag ? tDiag : tOffDiag);
          if (glossA > 0.01) {
            g.tex(expr, cx, cy, 24, 'formula', {color: P.gloss, a: cellProg * 0.94 * glossA});
          }
          if (whiteA > 0.01) {
            g.tex(expr, cx, cy, 24, 'formula', {color: P.white, a: cellProg * 0.94 * whiteA});
          }
        }
      }

      // Clean grid divider hairlines
      for (let k = 0; k <= nCells; k++) {
        const vx = gx0 + k * cw;
        const hy = gy0 + k * ch;
        g.line([vx, gy0, vx, gy1], P.axis, 1.4, tGridIn * 0.72);
        g.line([gx0, hy, gx1, hy], P.axis, 1.4, tGridIn * 0.72);
      }

      // SEG 10: Curved mirror arc linking (1,2) and (2,1) along ring rims without crossing formula text!
      if (tPairArc > 0.008) {
        const p12: Point = [gx0 + 1.5 * cw, gy0 + 0.5 * ch];
        const p21: Point = [gx0 + 0.5 * cw, gy0 + 1.5 * ch];
        drawRing(g, p12[0], p12[1], 34, P.gold, {st: 2.4, a: tPairArc * 0.88, glow: 10});
        drawRing(g, p21[0], p21[1], 34, P.gold, {st: 2.4, a: tPairArc * 0.88, glow: 10});
        drawCalloutArc(g, [p12[0] - 26, p12[1] + 24], [p21[0] + 26, p21[1] - 24], {
          bend: -0.32,
          color: P.green,
          st: 2.6,
          a: tPairArc * 0.92,
          t: tPairArc,
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.gold}}{(i, j) \\text{ and } (j, i) \\text{ both in } \\sum_{i \\ne j}}`,
          484,
          786,
          24,
          'formula',
          {a: tPairArc, glow: 6},
        );
      }

      // SEG 11: Crisp emerald outline around 2x2 sub-block for var(X+Y)
      if (tTwoVar > 0.008) {
        drawQuadBand(g, gx0 + 1, gy0 + 1, gx0 + 2 * cw - 1, gy0 + 2 * ch - 1, {
          line: P.green,
          st: 3.2,
          a: tTwoVar * 0.94,
          glow: 10,
        });
      }
    }

    // ---- RIGHT DERIVATION & TSITSIKLIS TYPO CATCH STAGE (x = 1360) ----
    const rx = 1360;

    if (tSumSq > 0.008) {
      g.tex(
        `\\mathrm{var}\\!\\left(\\sum_{i=1}^n X_i\\right) \\;=\\; \\mathbb{E}\\!\\left[\\left(\\sum_{i=1}^n X_i\\right)^{\\!2}\\right]`,
        rx,
        178,
        32,
        'formula',
        {color: P.white, a: clamp(tSumSq * 1.4), write: tSumSq, glow: 8},
      );
    }

    if (tDiagEq > 0.008) {
      g.tex(
        `\\text{Diagonal } (i = j):\\quad \\mathbb{E}[X_i^2] = \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)}`,
        rx,
        286,
        27,
        'formula',
        {color: P.white, a: clamp(tDiagEq * 1.4), write: tDiagEq, glow: 6},
      );
    }

    if (tOffEq > 0.008) {
      g.tex(
        `\\text{Off-diagonal } (i \\ne j):\\quad \\mathbb{E}[X_i X_j] = \\textcolor{${P.gold}}{\\mathrm{cov}(X_i, X_j)}`,
        rx,
        360,
        27,
        'formula',
        {color: P.white, a: clamp(tOffEq * 1.4), write: tOffEq, glow: 6},
      );
    }

    // Tsitsiklis Live Slide-Typo Catch at y = 502: typo equation stays rock-steady while coral slash strikes through the 2, then phaseSwaps cleanly to master law!
    const [typoOutA, cleanA] = phaseSwap(tTypoClean);

    if (tTypoIn > 0.008 && typoOutA > 0.008) {
      g.tex(
        `\\mathrm{var}\\!\\left(\\sum_{i=1}^n X_i\\right) = \\sum_{i=1}^n \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)} + \\textcolor{${P.coral}}{2}\\sum_{i \\ne j} \\textcolor{${P.gold}}{\\mathrm{cov}(X_i, X_j)}`,
        rx,
        502,
        29,
        'formula',
        {color: P.white, a: clamp(tTypoIn * 1.4) * typoOutA, write: tTypoIn, glow: 8},
      );
      if (tTypoSlash > 0.008) {
        const aSl = tTypoSlash * typoOutA;
        safeText(g, 'Slide Typo: Drop Extra 2!', 1454, 434, 23, 'anchor', {
          color: P.coral,
          a: aSl,
          weight: 700,
        });
        // Explicit animated coral strike-through slash dead-center across the spurious coral 2 at (1453.65, 497.77)!
        const sx0 = 1438;
        const sy0 = 514;
        const sx1 = mix(sx0, 1469, ease(tTypoSlash));
        const sy1 = mix(sy0, 481, ease(tTypoSlash));
        g.line([sx0, sy0, sx1, sy1], P.coral, 4.2, aSl, false, true, false, 12);
        drawRing(g, 1453.6, 497.8, 22, P.coral, {st: 2.2, a: aSl * 0.72, glow: 10});
      }
    }
    if (cleanA > 0.008) {
      drawCheckMark(g, 1002, 502, 15, P.green, {st: 3.2, a: cleanA, glow: 10});
      g.tex(
        `\\mathrm{var}\\!\\left(\\sum_{i=1}^n X_i\\right) = \\sum_{i=1}^n \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)} + \\sum_{i \\ne j} \\textcolor{${P.gold}}{\\mathrm{cov}(X_i, X_j)}`,
        rx,
        502,
        30,
        'formula',
        {color: P.white, a: cleanA, glow: 12},
      );
    }

    // Equivalent unordered pairs form with 2 * sum_{i < j} (SEG 10, y = 636)
    if (tUnordered > 0.008) {
      g.tex(
        `= \\sum_{i=1}^n \\textcolor{${P.cyan}}{\\mathrm{var}(X_i)} + \\textcolor{${P.green}}{2}\\sum_{i < j} \\textcolor{${P.gold}}{\\mathrm{cov}(X_i, X_j)}`,
        rx + 42,
        636,
        30,
        'formula',
        {color: P.white, a: clamp(tUnordered * 1.4), write: tUnordered, glow: 8},
      );
    }

    // Two-variable special case (SEG 11, y = 768 << 885)
    if (tTwoVar > 0.008) {
      g.tex(
        `\\mathrm{var}(X + Y) = \\textcolor{${P.cyan}}{\\mathrm{var}(X)} + \\textcolor{${P.cyan}}{\\mathrm{var}(Y)} + \\textcolor{${P.gold}}{2\\,\\mathrm{cov}(X, Y)}`,
        rx,
        768,
        31,
        'formula',
        {color: P.white, a: clamp(tTwoVar * 1.4), write: tTwoVar, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s38: INTERACTIVE QUESTION HOLD #4 — Four-Point Diamond Independence Trap
  // kind="question", frames=3668, speechFrames=3668, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (3653) via bLock -> 0 shimmer!
  // - Exact 1:1 isotropic diamond axes (160.0 px/unit on BOTH x and y)!
  // - (860..1060, 760..895) & y = 885..1080 SPOTLESS #000000 (NO custom countdown)!
  // - 100% neutral, unbiased options (A) Yes vs (B) No (ZERO spoilers!).
  // --------------------------------------------------------------------------
  s38_zero_cov_independence_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3653: bit-identical across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tKnown = onAt(bLock, 378, 68); // 378..527: "independence forces zero covariance"
    const tReverse = onAt(bLock, 797, 64); // 797..826: "reverse the arrow"
    const tAxesIn = onAt(bLock, 948, 72); // 948..1060: "scatter distribution in the x y plane"
    const tDiamond = onAt(bLock, 1343, 68); // 1343..1442: "equal probability 1/4 on four diamond vertices"
    const tPt1 = onAt(bLock, 1576, 48); // 1576..1613: "(1, 0)"
    const tPt2 = onAt(bLock, 1654, 48); // 1654..1682: "(-1, 0)"
    const tPt3 = onAt(bLock, 1723, 48); // 1723..1746: "(0, 1)"
    const tPt4 = onAt(bLock, 1792, 48); // 1792..1828: "(0, -1)"
    const tMeans = onAt(bLock, 1946, 64); // 1946..2071: "both E[X] and E[Y] equal zero"
    const tXY0 = onAt(bLock, 2381, 64); // 2381..2498: "X times Y is identically zero"
    const tCov0 = onAt(bLock, 2617, 70); // 2617..2862: "cov(X, Y) = E[XY] = 0"
    const tSymHalo = onAt(bLock, 2983, 70); // 2983..3238: "perfectly balanced ... zero linear tilt"
    const tObsX1 = onAt(bLock, 3361, 56); // 3361..3404: "suppose you learn X equals one" (finishes 3417)
    const tOptA = onAt(bLock, 3495, 56); // 3495..3551: neutral option (A) Yes
    const tOptB = onAt(bLock, 3555, 56); // 3555..3611: neutral option (B) No (finishes 3611 << 3653!)

    // Top Hero Question Prompt
    safeText(g, 'Does Zero Covariance Imply Independence?', 960, 60, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT EXACT 1:1 ISOTROPIC 4-POINT DIAMOND STAGE ----
    // x in [255..735] (480px / 3.0 = 160.0 px/unit), y in [195..675] (480px / 3.0 = 160.0 px/unit)
    // Entire left stage stays strictly inside x in [175..815], y in [145..725] -> FAR clear of (860..1060, 760..895)!
    const ax = createAxes2D({
      x0: 255,
      x1: 735,
      y0: 675,
      y1: 195,
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
    });
    const ox = ax.px(0); // 495
    const oy = ax.py(0); // 435

    const pR: Point = [ax.px(1), ax.py(0)]; // (655, 435)
    const pL: Point = [ax.px(-1), ax.py(0)]; // (335, 435)
    const pT: Point = [ax.px(0), ax.py(1)]; // (495, 275)
    const pB: Point = [ax.px(0), ax.py(-1)]; // (495, 595)

    if (tAxesIn > 0.008) {
      // Subtle symmetry circle passing through all 4 vertices (r = 160px) on SEG 09
      if (tSymHalo > 0.008) {
        drawRing(g, ox, oy, 160, P.gloss, {st: 1.6, a: tSymHalo * 0.34, glow: 4, segs: 64});
      }

      // Dashed diamond connecting the 4 vertices (arrow=false!)
      if (tDiamond > 0.008) {
        g.path([pR, pT, pL, pB, pR], P.gloss, 2.0, tDiamond * 0.56, false, true, 4);
        g.tex(`P = \\tfrac{1}{4}\\;\\text{each}`, 688, 222, 23, 'formula', {
          color: P.gold,
          a: tDiamond * 0.92,
          glow: 6,
        });
      }

      // Exact isotropic origin-centered axes
      drawOriginAxes(g, ax, {
        a: tAxesIn * 0.92,
        labelSize: 25,
        xTicks: [-1, 1],
        yTicks: [-1, 1],
      });

      // Symmetry origin marker (SEG 06)
      if (tMeans > 0.008) {
        drawRing(g, ox, oy, 9, P.gloss, {st: 1.8, a: tMeans * 0.72});
      }

      // All 4 equal-probability vertices in IDENTICAL neutral luminous gold (ZERO spoiler!)
      if (tPt1 > 0.008) {
        drawRing(g, pR[0], pR[1], 14, P.gold, {st: 2.4, a: tPt1 * 0.85, glow: 10});
        drawGlowDot(g, pR[0], pR[1], 8.0, P.gold, {a: tPt1, glow: 12});
        g.tex(`(1,\\, 0)`, pR[0] + 34, pR[1] - 34, 24, 'formula', {color: P.white, a: tPt1, glow: 6});
      }
      if (tPt2 > 0.008) {
        drawRing(g, pL[0], pL[1], 14, P.gold, {st: 2.4, a: tPt2 * 0.85, glow: 10});
        drawGlowDot(g, pL[0], pL[1], 8.0, P.gold, {a: tPt2, glow: 12});
        g.tex(`(-1,\\, 0)`, pL[0] - 42, pL[1] - 34, 24, 'formula', {color: P.white, a: tPt2, glow: 6});
      }
      if (tPt3 > 0.008) {
        drawRing(g, pT[0], pT[1], 14, P.gold, {st: 2.4, a: tPt3 * 0.85, glow: 10});
        drawGlowDot(g, pT[0], pT[1], 8.0, P.gold, {a: tPt3, glow: 12});
        g.tex(`(0,\\, 1)`, pT[0] + 54, pT[1] - 20, 24, 'formula', {color: P.white, a: tPt3, glow: 6});
      }
      if (tPt4 > 0.008) {
        drawRing(g, pB[0], pB[1], 14, P.gold, {st: 2.4, a: tPt4 * 0.85, glow: 10});
        drawGlowDot(g, pB[0], pB[1], 8.0, P.gold, {a: tPt4, glow: 12});
        g.tex(`(0,\\, -1)`, pB[0] + 62, pB[1] + 22, 24, 'formula', {color: P.white, a: tPt4, glow: 6});
      }
    }

    // ---- RIGHT PROMPT & NEUTRAL OPTIONS STAGE (x in [1085..1845], y in [150..705]) ----
    // Strictly right of x=1060 AND strictly above y=760 -> 0px inside timer zone!
    const rx = 1465;

    if (tKnown > 0.008) {
      g.tex(
        `\\text{Known:}\\quad \\textcolor{${P.green}}{X \\perp Y} \\;\\Longrightarrow\\; \\mathrm{cov}(X, Y) = 0`,
        rx,
        172,
        29,
        'formula',
        {color: P.white, a: clamp(tKnown * 1.4), write: tKnown, glow: 8},
      );
    }

    if (tReverse > 0.008) {
      g.tex(
        `\\text{Converse?}\\quad \\mathrm{cov}(X, Y) = 0 \\;\\stackrel{?}{\\Longrightarrow}\\; X \\perp Y`,
        rx,
        244,
        30,
        'formula',
        {color: P.gold, a: clamp(tReverse * 1.4), write: tReverse, glow: 8},
      );
    }

    if (tMeans > 0.008) {
      g.tex(
        `\\mathbb{E}[X] = 0, \\qquad \\mathbb{E}[Y] = 0`,
        rx,
        336,
        29,
        'formula',
        {color: P.gloss, a: clamp(tMeans * 1.4), write: tMeans},
      );
    }

    if (tXY0 > 0.008) {
      g.tex(
        `X \\cdot Y \\;=\\; 0 \\quad \\text{at every vertex}`,
        rx,
        406,
        28,
        'formula',
        {color: P.white, a: clamp(tXY0 * 1.4), write: tXY0, glow: 6},
      );
    }

    if (tCov0 > 0.008) {
      g.tex(
        `\\mathrm{cov}(X, Y) \\;=\\; \\mathbb{E}[XY] \\;=\\; \\textcolor{${P.gold}}{0}`,
        rx,
        480,
        34,
        'formula',
        {color: P.white, a: clamp(tCov0 * 1.4), write: tCov0, glow: 10},
      );
    }

    if (tObsX1 > 0.008) {
      g.tex(
        `\\text{Suppose you observe }\\; \\textcolor{${P.cyan}}{X = 1}\\, :`,
        rx,
        566,
        27,
        'formula',
        {color: P.white, a: clamp(tObsX1 * 1.4), write: tObsX1, glow: 6},
      );
    }

    // Two 100% NEUTRAL, EQUAL-WEIGHT OPTIONS (A) Yes vs (B) No at y = 654 (<< 760!)
    const optY = 654;
    if (tOptA > 0.008) {
      drawRing(g, 1175, optY, 22, P.gold, {st: 2.5, a: tOptA, glow: 8});
      safeText(g, 'A', 1175, optY, 23, 'anchor', {color: P.white, a: tOptA, weight: 700});
      g.tex(`\\text{Yes }\\; (X \\perp Y)`, 1220, optY, 30, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tOptA * 1.4),
        write: tOptA,
        glow: 6,
      });
    }
    if (tOptB > 0.008) {
      drawRing(g, 1515, optY, 22, P.gold, {st: 2.5, a: tOptB, glow: 8});
      safeText(g, 'B', 1515, optY, 23, 'anchor', {color: P.white, a: tOptB, weight: 700});
      g.tex(`\\text{No }\\; (X \\not\\perp Y)`, 1560, optY, 30, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tOptB * 1.4),
        write: tOptB,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s39: Zero Covariance Does Not Imply Independence (Resolution & Proof)
  // frames=3543, speechFrames=3504, holdFrames=0, maxAnimFinish<=3489
  // --------------------------------------------------------------------------
  s39_independence_vs_uncorrelated: (g, b) => {
    const intro = b.intro(0.5);
    const tVerdictTop = onAt(b, 92, 64); // 106..289: "emphatic no, zero covariance never guarantees independence"
    const tDivider = onAt(b, 396, 64); // 396..550: "Verify both directions cleanly"

    // Left column: Forward direction proof X _|_ Y => cov(X,Y) = 0 (SEG 03..06)
    const tFwdHdr = onAt(b, 685, 58); // 685..821: "Forward: suppose X and Y are independent"
    const tFwdDev = onAt(b, 906, 62); // 911..1025: "centered deviations are independent too"
    const tFwdFac = onAt(b, 1073, 72); // 1073..1405: "covariance factors into E[X-E[X]] * E[Y-E[Y]]"
    const tFwdZero = onAt(b, 1560, 68); // 1594..1789: "product equals zero times zero equals zero"
    const tFwdLock = onAt(b, 1850, 68); // 1850..1985: "independence always implies zero covariance"
    const tUncorr = onAt(b, 2062, 56); // 2062..2111: "X and Y are uncorrelated"

    // Right column: Diamond counterexample breaking the converse (SEG 07..10)
    const tConvIn = onAt(b, 2221, 72); // 2221..2425: "test the converse on our four-point diamond"
    const tUncond = onAt(b, 2540, 62); // 2561..2686: "Unconditionally Y can be -1, 0, or +1"
    const tCondX1 = onAt(b, 2791, 74); // 2791..2850: "moment you observe X equals one"
    const tCondCollapse = onAt(b, 2899, 68); // 2899..3004: "Y collapses with certainty onto zero"
    const tFinalNote = onAt(b, 3133, 70); // 3133..3463: "strongly dependent; covariance detects only linear tilts" (finishes 3203 <= 3489!)

    // Top Hero Header & Emphatic One-Way Verdict
    safeText(g, 'Independence vs. Uncorrelated', 960, 56, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    if (tVerdictTop > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{X \\perp Y \\;\\Longrightarrow\\; \\mathrm{cov}(X, Y) = 0} \\qquad\\text{but}\\qquad \\textcolor{${P.coral}}{\\mathrm{cov}(X, Y) = 0 \\;\\nRightarrow\\; X \\perp Y}`,
        960,
        130,
        30,
        'formula',
        {color: P.gloss, a: clamp(tVerdictTop * 1.4), write: tVerdictTop, glow: 8},
      );
    }

    // Subtle vertical divider between Forward Proof (left) & Converse Counterexample (right)
    if (tDivider > 0.008) {
      g.line([960, 192, 960, 822], P.axis, 1.8, tDivider * 0.55);
    }

    // ---- LEFT COLUMN: FORWARD PROOF (x = 485) ----
    const lx = 485;
    if (tFwdHdr > 0.008) {
      safeText(g, 'Forward: Independence', lx, 214, 26, 'anchor', {
        color: P.green,
        a: tFwdHdr,
        weight: 700,
      });
      g.tex(`\\text{Assume }\\; \\textcolor{${P.green}}{X \\perp Y}`, lx, 276, 30, 'formula', {
        color: P.white,
        a: clamp(tFwdHdr * 1.4),
        write: tFwdHdr,
        glow: 6,
      });
    }

    if (tFwdDev > 0.008) {
      g.tex(
        `\\big(\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X]\\big) \\;\\perp\\; \\big(\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y]\\big)`,
        lx,
        358,
        29,
        'formula',
        {color: P.white, a: clamp(tFwdDev * 1.4), write: tFwdDev, glow: 6},
      );
    }

    if (tFwdFac > 0.008) {
      g.tex(
        `\\mathrm{cov}(X, Y) = \\mathbb{E}\\big[\\textcolor{${P.cyan}}{X} - \\mathbb{E}[X]\\big] \\cdot \\mathbb{E}\\big[\\textcolor{${P.gold}}{Y} - \\mathbb{E}[Y]\\big]`,
        lx,
        452,
        27,
        'formula',
        {color: P.white, a: clamp(tFwdFac * 1.4), write: tFwdFac, glow: 8},
      );
    }

    if (tFwdZero > 0.008) {
      g.tex(
        `= \\; \\textcolor{${P.gold}}{0} \\cdot \\textcolor{${P.gold}}{0} \\;=\\; \\textcolor{${P.green}}{0}`,
        lx,
        536,
        35,
        'formula',
        {color: P.white, a: clamp(tFwdZero * 1.4), write: tFwdZero, glow: 10},
      );
    }

    if (tFwdLock > 0.008) {
      drawCheckMark(g, 246, 654, 16, P.green, {st: 3.4, a: tFwdLock, glow: 10});
      g.tex(
        `\\textcolor{${P.green}}{X \\perp Y \\;\\Longrightarrow\\; \\mathrm{cov}(X, Y) = 0}`,
        lx + 18,
        654,
        33,
        'formula',
        {a: clamp(tFwdLock * 1.4), write: tFwdLock, glow: 12},
      );
    }

    if (tUncorr > 0.008) {
      safeText(g, 'Uncorrelated (One-Way Arrow)', lx, 744, 24, 'anchor', {
        color: P.lightCyan,
        a: tUncorr * 0.94,
        weight: 700,
      });
    }

    // ---- RIGHT COLUMN: DIAMOND COUNTEREXAMPLE (x = 1435) ----
    const rx = 1435;
    if (tConvIn > 0.008) {
      safeText(g, 'Converse Fails: 4-Point Diamond', rx, 214, 26, 'anchor', {
        color: P.coral,
        a: tConvIn,
        weight: 700,
      });

      // Exact 1:1 isotropic diamond axes (300px / 3.0 = 100.0 px/unit on BOTH x and y!)
      const ax = createAxes2D({
        x0: 1285,
        x1: 1585,
        y0: 582,
        y1: 282,
        xRange: [-1.5, 1.5],
        yRange: [-1.5, 1.5],
      });
      const pR: Point = [ax.px(1), ax.py(0)];
      const pL: Point = [ax.px(-1), ax.py(0)];
      const pT: Point = [ax.px(0), ax.py(1)];
      const pB: Point = [ax.px(0), ax.py(-1)];

      g.path([pR, pT, pL, pB, pR], P.axis, 1.8, tConvIn * 0.55, false, true);
      drawOriginAxes(g, ax, {a: tConvIn * 0.9, labelSize: 23});

      g.tex(`\\mathrm{cov}(X, Y) = 0`, 1225, 304, 24, 'formula', {color: P.gold, a: tConvIn * 0.92, glow: 6});

      // Unconditional Y range markers {-1, 0, +1} along y-axis (SEG 08)
      const uncondRingA = tUncond * (1 - 0.72 * ease(tCondX1));
      if (uncondRingA > 0.008) {
        for (const yv of [-1, 0, 1]) {
          drawRing(g, ax.px(0), ax.py(yv), 12, P.lightCyan, {st: 2.0, a: uncondRingA * 0.85, glow: 6});
        }
      }

      // Conditioning slice at X = 1 collapsing Y with certainty onto 0! (SEG 09)
      if (tCondX1 > 0.008) {
        const sliceTop = mix(ax.py(0), ax.y1 + 6, ease(tCondX1));
        const sliceBot = mix(ax.py(0), ax.y0 - 6, ease(tCondX1));
        g.line([pR[0], sliceTop, pR[0], sliceBot], P.coral, 2.8, tCondX1 * 0.92, false, true, true, 10);
        g.tex(`\\textcolor{${P.cyan}}{X = 1}`, pR[0] + 52, ax.y1 + 24, 23, 'formula', {a: tCondX1, glow: 6});
      }
      if (tCondCollapse > 0.008) {
        // Horizontal certainty beam projecting from (1, 0) straight back onto Y = 0!
        const beamX = mix(pR[0], ax.px(0), ease(tCondCollapse));
        g.line([pR[0], pR[1], beamX, pR[1]], P.gold, 3.6, tCondCollapse * 0.95, true, true, false, 12);
        drawRing(g, ax.px(0), ax.py(0), 14, P.gold, {st: 2.6, a: tCondCollapse, glow: 12});
      }

      // 4 diamond vertices: non-conditioned 3 smoothly dim when X = 1 is observed!
      const dimOther = mix(1, 0.24, ease(tCondX1));
      const [rGold, rCoral] = crossfade(tCondX1);
      if (rGold > 0.01) drawGlowDot(g, pR[0], pR[1], 7.8, P.gold, {a: tConvIn * rGold, glow: 12});
      if (rCoral > 0.01) {
        drawRing(g, pR[0], pR[1], 16, P.coral, {st: 2.8, a: tConvIn * rCoral, glow: 14});
        drawGlowDot(g, pR[0], pR[1], 8.5, P.coral, {a: tConvIn * rCoral, glow: 14});
      }
      g.tex(`(1, 0)`, pR[0] + 44, pR[1] - 26, 22, 'formula', {color: P.white, a: tConvIn});

      for (const [pt, lbl, ox, oy] of [
        [pL, '(-1, 0)', -44, -24],
        [pT, '(0, 1)', 46, -16],
        [pB, '(0, -1)', 52, 16],
      ] as readonly [Point, string, number, number][]) {
        drawGlowDot(g, pt[0], pt[1], 7.0, P.gold, {a: tConvIn * dimOther, glow: 8 * dimOther});
        g.tex(lbl, pt[0] + ox, pt[1] + oy, 21, 'formula', {color: P.gloss, a: tConvIn * dimOther});
      }

      // Unconditional vs Conditional equations below diamond (y = 648 & y = 716)
      if (tUncond > 0.008) {
        g.tex(
          `\\text{Unconditional: }\\; \\textcolor{${P.gold}}{Y} \\in \\{-1,\\, 0,\\, +1\\}`,
          rx,
          648,
          26,
          'formula',
          {color: P.gloss, a: clamp(tUncond * 1.4), write: tUncond},
        );
      }
      if (tCondCollapse > 0.008) {
        g.tex(
          `P(\\textcolor{${P.gold}}{Y = 0} \\mid \\textcolor{${P.cyan}}{X = 1}) \\;=\\; \\textcolor{${P.coral}}{1}`,
          rx,
          716,
          31,
          'formula',
          {color: P.white, a: clamp(tCondCollapse * 1.4), write: tCondCollapse, glow: 10},
        );
      }
      if (tFinalNote > 0.008) {
        safeText(g, 'Dependent · Linear Tilts Only', rx, 792, 24, 'anchor', {
          color: P.coral,
          a: tFinalNote,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s40: Why Covariance Has the Wrong Units -> Launch of Correlation rho
  // frames=4229, speechFrames=4133, holdFrames=0, maxAnimFinish<=4118
  // --------------------------------------------------------------------------
  s40_covariance_units_problem: (g, b) => {
    const intro = b.intro(0.5);
    const tRecap = onAt(b, 41, 64) * offAt(b, 410, 44); // 41..300: opening bridge -> clears at 454 < 480
    const tFlawHdr = onAt(b, 505, 62); // 520..691: "awkward flaw ... wrong units"
    const tPlotIn = onAt(b, 780, 76); // 780..1004: "X measures height in meters and Y weight in kg"
    const tUnitsEq = onAt(b, 1115, 72); // 1115..1385: "units of meter kilograms"
    const tDotBraces = onAt(b, 1135, 60) * offAt(b, 2090, 44); // deviation braces on height-weight dot
    const tCov50 = onAt(b, 1535, 68); // 1535..1644: "cov(X, Y) equals fifty"
    const tAmbig = onAt(b, 1730, 62) * offAt(b, 2090, 44); // 1754..2044: "strong or weak? cannot tell"

    // Relabel exact same cloud from meters -> millimeters (1000X)! (SEG 07..08)
    const tRelabel = onAt(b, 2322, 84); // 2322..2524: "from meters to millimeters replacing X by 1000 X"
    const tSameCloud = onAt(b, 2599, 60); // 2599..2678: "underlying physical relationship never budged"
    const tExplode = onAt(b, 2744, 82); // 2744..2897: "covariance explodes one thousand times larger"

    // Variance -> StdDev parallel & Dimensionless Correlation Launch (SEG 09..11)
    const tStdRecall = onAt(b, 3014, 68); // 3014..3160: "standard deviation cured variance's squared units"
    const tScaleFree = onAt(b, 3344, 66); // 3344..3690: "pure scale-free number ... m, mm, inches"
    const tRhoLaunch = onAt(b, 3764, 96); // 3764..4086: "Dividing by both standard deviations -> rho(X,Y)" (finishes 3860 <= 4118!)

    // Top Hero Header
    safeText(g, 'Why Covariance Has the Wrong Units', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Brief Opening Recap (SEG 01, cleanly exits before flaw & plot!)
    if (tRecap > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathrm{cov}(X, Y) > 0 / < 0} \\qquad\\cdot\\qquad \\mathrm{var}\\!\\left(\\sum X_i\\right) = \\sum \\mathrm{var}(X_i) + \\sum_{i \\ne j} \\mathrm{cov}(X_i, X_j)`,
        960,
        445,
        30,
        'formula',
        {color: P.white, a: tRecap, glow: 8},
      );
    }

    // ---- LEFT HEIGHT-VS-WEIGHT SCATTER STAGE (100% FROZEN DOTS ACROSS UNIT SWITCH!) ----
    const ax = createAxes2D({
      x0: 172,
      x1: 902,
      y0: 716,
      y1: 204,
      xRange: [1.45, 2.00],
      yRange: [48, 94],
    });

    if (tPlotIn > 0.008) {
      // Draw axes without auto x-ticks so we can phaseSwap meters <-> millimeters seamlessly!
      drawAxes2D(g, ax, {
        a: tPlotIn * 0.92,
        xTicks: [],
        yTicks: [55, 70, 85],
        gridAlpha: 0.07,
      });
      g.tex(`\\textcolor{${P.gold}}{Y}\\;(\\text{kg})`, ax.x0, ax.y1 - 34, 24, 'formula', {
        color: P.gloss,
        a: tPlotIn * 0.94,
      });

      // Custom x-axis tick marks & phaseSwapped labels (meters -> millimeters)
      const [mA, mmA] = phaseSwap(tRelabel);
      const tickVals = [1.5, 1.7, 1.9] as const;
      for (const tv of tickVals) {
        const sx = ax.px(tv);
        g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, tPlotIn * 0.85);
        if (mA > 0.008) {
          safeText(g, tv.toFixed(1), sx, ax.y0 + 28, 21, 'number', {color: P.cyan, a: tPlotIn * mA});
        }
        if (mmA > 0.008) {
          safeText(g, String(Math.round(tv * 1000)), sx, ax.y0 + 28, 21, 'number', {
            color: P.coral,
            a: tPlotIn * mmA,
            weight: 700,
          });
        }
      }

      // X-axis unit badge cleanly phaseSwapping X (m) -> 1000 X (mm) (below ticks at y = 790)
      const xLblX = (ax.x0 + ax.x1) * 0.5;
      if (mA > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{X}\\;(\\text{meters})`, xLblX, ax.y0 + 74, 25, 'formula', {
          color: P.gloss,
          a: tPlotIn * mA,
          glow: 6,
        });
      }
      if (mmA > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{1000\\,X}\\;(\\text{millimeters})`, xLblX, ax.y0 + 74, 25, 'formula', {
          color: P.coral,
          a: tPlotIn * mmA,
          glow: 10,
        });
      }

      // Mean crosshair (1.725 m, 71 kg) — dashed, arrow=false!
      const smx = ax.px(1.725);
      const smy = ax.py(71.0);
      g.line([smx, ax.y0, smx, ax.y1 + 6], P.axis, 1.5, tPlotIn * 0.55, false, false, true);
      g.line([ax.x0, smy, ax.x1, smy], P.axis, 1.5, tPlotIn * 0.55, false, false, true);

      // Identical physical scatter cloud (NEVER moves when meters -> millimeters!)
      for (let i = 0; i < HEIGHT_WEIGHT_CLOUD.length; i++) {
        const [hx, wy] = HEIGHT_WEIGHT_CLOUD[i];
        const ptA = ease(clamp(tPlotIn * 1.45 - (i / HEIGHT_WEIGHT_CLOUD.length) * 0.45));
        if (ptA <= 0.008) continue;
        drawGlowDot(g, ax.px(hx), ax.py(wy), 6.2, P.green, {a: ptA * 0.94, glow: 9});
      }

      // Deviation unit braces on SEG 04 (outermost dot index 8 -> spotless black clearance!)
      if (tDotBraces > 0.008) {
        const [hx, wy] = HEIGHT_WEIGHT_CLOUD[8];
        const sx = ax.px(hx);
        const sy = ax.py(wy);
        drawRing(g, sx, sy, 12, P.gold, {st: 2.2, a: tDotBraces, glow: 8});
        drawBrace(g, smx, sx, sy - 10, {dir: 'up', depth: 12, color: P.cyan, st: 2.0, a: tDotBraces, glow: 6});
        g.tex(`\\textcolor{${P.cyan}}{\\Delta x\\;(\\text{m})}`, (smx + sx) * 0.5, sy - 42, 21, 'formula', {
          a: tDotBraces,
        });
        drawVerticalBrace(g, sx + 10, sy, smy, {
          side: 'right',
          depth: 12,
          color: P.gold,
          st: 2.0,
          a: tDotBraces,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{\\Delta y\\;(\\text{kg})}`, sx + 74, (sy + smy) * 0.5, 21, 'formula', {
          a: tDotBraces,
        });
      }

      // Calm green badge confirming the physical cloud never budged (SEG 08)
      if (tSameCloud > 0.008) {
        safeText(g, 'Same Physical Dataset', (ax.x0 + ax.x1) * 0.5, 146, 25, 'anchor', {
          color: P.green,
          a: tSameCloud,
          weight: 700,
        });
      }
    }

    // ---- RIGHT DIMENSIONAL DISTORTION & CORRELATION LAUNCH LEDGER (x = 1430) ----
    const rx = 1430;

    if (tFlawHdr > 0.008) {
      safeText(g, 'Awkward Flaw: Physical Units', rx, 146, 26, 'anchor', {
        color: P.coral,
        a: tFlawHdr,
        weight: 700,
      });
    }

    if (tUnitsEq > 0.008) {
      g.tex(
        `\\text{units}\\big(\\mathrm{cov}(X, Y)\\big) \\;=\\; \\textcolor{${P.cyan}}{\\text{m}} \\cdot \\textcolor{${P.gold}}{\\text{kg}}`,
        rx,
        228,
        29,
        'formula',
        {color: P.white, a: clamp(tUnitsEq * 1.4), write: tUnitsEq, glow: 8},
      );
    }

    if (tCov50 > 0.008) {
      g.tex(
        `\\mathrm{cov}(X, Y) \\;=\\; \\textcolor{${P.gold}}{50}\\;\\text{m}\\cdot\\text{kg}`,
        rx,
        322,
        32,
        'formula',
        {color: P.white, a: clamp(tCov50 * 1.4), write: tCov50, glow: 8},
      );
    }

    // SEG 05..06 ambiguity prompt (cleanly clears before SEG 08 blowup!)
    if (tAmbig > 0.008) {
      safeText(g, 'Strong or Weak? Raw 50 Cannot Tell', rx, 408, 24, 'anchor', {
        color: P.gloss,
        a: tAmbig,
        weight: 700,
      });
    }

    // SEG 08: x1000 Explosion in Coral (y = 424)
    if (tExplode > 0.008) {
      g.tex(
        `\\mathrm{cov}(\\textcolor{${P.coral}}{1000\\,X},\\, Y) \\;=\\; \\textcolor{${P.coral}}{50{,}000}\\;\\text{mm}\\cdot\\text{kg}`,
        rx,
        420,
        32,
        'formula',
        {color: P.white, a: clamp(tExplode * 1.4), write: tExplode, glow: 12},
      );
      // Dynamic coral distortion gauge bar expanding cleanly below
      const barX0 = 1140;
      const barW = mix(14, 580, ease(tExplode));
      drawQuadBand(g, barX0, 470, barX0 + barW, 484, {
        fill: P.coral,
        fill2: P.orange,
        fillAlpha: 0.72,
        a: tExplode,
        glow: 10,
        main: true,
      });
      g.tex(`\\textcolor{${P.coral}}{\\times\\, 1000}`, barX0 + barW + 52, 477, 24, 'formula', {
        a: tExplode,
        glow: 8,
      });
    }

    // SEG 09: Standard Deviation Cure Recall (y = 568)
    if (tStdRecall > 0.008) {
      g.tex(
        `\\sigma_X = \\sqrt{\\mathrm{var}(X)} \\quad (\\text{restores units of } X)`,
        rx,
        568,
        26,
        'formula',
        {color: P.lightCyan, a: clamp(tStdRecall * 1.4), write: tStdRecall, glow: 6},
      );
    }

    // SEG 10: Scale-Free Requirement (y = 648)
    if (tScaleFree > 0.008) {
      safeText(g, 'Need a Pure Scale-Free Number', rx, 648, 25, 'anchor', {
        color: P.gold,
        a: tScaleFree,
        weight: 700,
      });
    }

    // SEG 11: Dimensionless Correlation Launch (y = 758 << 885!)
    if (tRhoLaunch > 0.008) {
      drawCalloutArc(g, [1430, 676], [1430, 710], {
        bend: 0,
        color: P.purple,
        st: 2.4,
        a: tRhoLaunch * 0.9,
        t: tRhoLaunch,
        glow: 8,
      });
      g.tex(
        `\\textcolor{${P.purple}}{\\rho(X, Y)} \\;=\\; \\frac{\\mathrm{cov}(X, Y)}{\\textcolor{${P.cyan}}{\\sigma_X}\\,\\textcolor{${P.gold}}{\\sigma_Y}}`,
        rx,
        768,
        39,
        'formula',
        {color: P.white, a: clamp(tRhoLaunch * 1.4), write: tRhoLaunch, glow: 14},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
