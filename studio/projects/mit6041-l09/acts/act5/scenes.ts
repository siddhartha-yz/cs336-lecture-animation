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
  drawSurface3D,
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
// Pure-Geometry Living Helpers for Act 5 (ZERO g.rect(), ZERO CJK, PALETTE only)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Crisp vertical curly brace along x spanning [y0, y1] (pure Bezier + line, zero boxes). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'right' as 'left' | 'right',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  if (a <= 0.01 || Math.abs(y1 - y0) < 16) return;
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const ym = (top + bot) * 0.5;
  const span = bot - top;
  const s = dir === 'right' ? 1 : -1;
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

/** Crisp geometric checkmark path (zero boxes). */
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
      [cx - r * 0.72, cy + r * 0.04],
      [cx - r * 0.16, cy + r * 0.58],
      [cx + r * 0.84, cy - r * 0.58],
    ],
    color,
    st,
    a,
    true,
    false,
    glow,
  );
}

/** Luminous triangular gravity fulcrum resting directly beneath (cx, tipY). */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  a: number,
  glow = 10,
): void {
  if (a <= 0.01) return;
  const h = size * 0.92;
  const w = size * 0.64;
  g.poly(
    [
      [cx, tipY],
      [cx - w, tipY + h],
      [cx + w, tipY + h],
    ],
    {fill: color, fillAlpha: 0.24, line: color, st: 2.6, a, glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 5.5, color, {a, glow: glow + 2});
}

/** Filled area under a 2D curve using g.poly + luminous top ridge (zero g.rect). */
function drawShadedUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fillAlpha = 0.26,
    a = 1,
    steps = 72,
    lineColor,
    st = 3.2,
    glow = 10,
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
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 6, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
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

/** Shaded uniform plateau slab via g.poly + glowing top ridge & subtle vertical side guides (zero g.rect). */
function drawUniformSlab(
  g: Stage,
  ax: Axes2D,
  xFrom: number,
  xTo: number,
  heightVal: number,
  color: string,
  {
    fillAlpha = 0.26,
    a = 1,
    st = 3.8,
    glow = 12,
    fill2,
    dashedSides = true,
  }: {
    fillAlpha?: number;
    a?: number;
    st?: number;
    glow?: number;
    fill2?: string;
    dashedSides?: boolean;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4 || heightVal <= 1e-4) return;
  const sx0 = ax.px(xFrom);
  const sx1 = ax.px(xTo);
  const yBase = ax.py(0);
  const yTop = Math.max(ax.y1 - 4, ax.py(heightVal));
  if (yBase - yTop < 1.5) return;
  g.poly(
    [
      [sx0, yBase],
      [sx0, yTop],
      [sx1, yTop],
      [sx1, yBase],
    ],
    {fill: color, fill2, fillAlpha, a, st: 0, main: true},
  );
  g.line([sx0, yTop, sx1, yTop], color, st, a * 0.98, false, true, false, glow);
  g.line([sx0, yBase, sx0, yTop], color, 2.0, a * 0.72, false, false, dashedSides);
  g.line([sx1, yBase, sx1, yTop], color, 2.0, a * 0.72, false, false, dashedSides);
}

/**
 * Tactile beveled luminous wooden/math stick drawn purely with g.poly + grain lines (ZERO g.rect!).
 * Supports jagged fracture ends and gentle rigid-body drift/rotation when snapped off.
 */
function drawBeveledStick(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  halfH: number,
  {
    fill = P.gold as string,
    fill2 = P.orange as string,
    line = P.gold as string,
    fiberColor = P.white as string,
    fillAlpha = 0.34,
    a = 1,
    glow = 10,
    bevel = 7,
    leftJagged = false,
    rightJagged = false,
    dx = 0,
    dy = 0,
    angle = 0,
    pivotX = x0,
    pivotY = cy,
    main = true,
  } = {},
): void {
  if (a <= 0.008 || x1 - x0 < 12) return;
  const bv = Math.min(bevel, (x1 - x0) * 0.14, halfH * 0.65);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const xf = (px: number, py: number): Point => {
    const rx = px - pivotX;
    const ry = py - pivotY;
    return [pivotX + rx * cosA - ry * sinA + dx, pivotY + rx * sinA + ry * cosA + dy];
  };

  const pts: Point[] = [];
  // Top edge left -> right
  if (leftJagged) {
    pts.push(xf(x0, cy - halfH));
  } else {
    pts.push(xf(x0 + bv, cy - halfH));
  }
  if (rightJagged) {
    pts.push(xf(x1, cy - halfH));
    // Crisp jagged fracture fissure on right end
    pts.push(xf(x1 - 7, cy - halfH * 0.38));
    pts.push(xf(x1 + 5, cy + halfH * 0.06));
    pts.push(xf(x1 - 6, cy + halfH * 0.52));
    pts.push(xf(x1 + 1, cy + halfH));
  } else {
    pts.push(xf(x1 - bv, cy - halfH));
    pts.push(xf(x1, cy - halfH + bv));
    pts.push(xf(x1, cy + halfH - bv));
    pts.push(xf(x1 - bv, cy + halfH));
  }
  // Bottom edge right -> left
  if (leftJagged) {
    pts.push(xf(x0 + 1, cy + halfH));
    pts.push(xf(x0 - 6, cy + halfH * 0.52));
    pts.push(xf(x0 + 5, cy + halfH * 0.06));
    pts.push(xf(x0 - 7, cy - halfH * 0.38));
  } else {
    pts.push(xf(x0 + bv, cy + halfH));
    pts.push(xf(x0, cy + halfH - bv));
    pts.push(xf(x0, cy - halfH + bv));
  }

  g.poly(pts, {fill, fill2, fillAlpha, line, st: 2.6, a, glow, main});

  // Subtle internal luminous wood-grain / specular sheen lines
  const insetL = leftJagged ? 12 : bv + 8;
  const insetR = rightJagged ? 12 : bv + 8;
  if (x1 - x0 > insetL + insetR + 24) {
    const pA1 = xf(x0 + insetL, cy - halfH * 0.42);
    const pA2 = xf(x1 - insetR, cy - halfH * 0.42);
    g.line([pA1[0], pA1[1], pA2[0], pA2[1]], fiberColor, 1.3, a * 0.38);

    const pB1 = xf(x0 + insetL + 10, cy + halfH * 0.16);
    const pB2 = xf(x1 - insetR - 10, cy + halfH * 0.16);
    g.line([pB1[0], pB1[1], pB2[0], pB2[1]], line, 1.1, a * 0.3);
  }
}

/** Smooth blooming & fading fracture fissure spark when the stick snaps. */
function drawFractureSpark(
  g: Stage,
  x: number,
  y: number,
  prog: number,
  color: string,
  a = 1,
): void {
  const u = clamp(prog);
  if (a <= 0.01 || u <= 0.01 || u >= 0.99) return;
  const env = Math.sin(u * Math.PI);
  const alpha = a * env;
  const r = mix(10, 44, ease(u));
  drawRing(g, x, y, r, color, {st: 2.4, a: alpha * 0.85, glow: 12});
  drawGlowDot(g, x, y, mix(8, 3, u), P.white, {a: alpha, glow: 14});
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2 + 0.35;
    const r0 = r * 0.42;
    const r1 = r * 1.18;
    g.line(
      [x + Math.cos(ang) * r0, y + Math.sin(ang) * r0, x + Math.cos(ang) * r1, y + Math.sin(ang) * r1],
      color,
      2.0,
      alpha * 0.8,
      false,
      false,
      false,
      8,
    );
  }
}

/** 3D projected polygon fill/stroke helper for cinema3d planes and vertical curtains. */
function drawPoly3D(
  g: Stage,
  cam: Cam3D,
  pts3: readonly Vec3[],
  opts: {fill?: string; fill2?: string; fillAlpha?: number; line?: string; st?: number; a?: number; glow?: number; main?: boolean},
): void {
  if ((opts.a ?? 1) <= 0.008 || pts3.length < 3) return;
  const pts2: Point[] = [];
  for (const p of pts3) {
    const pr = cam.project(p);
    if (!pr.visible) return;
    pts2.push([pr.x, Math.min(855, pr.y)]);
  }
  g.poly(pts2, opts);
}

/** Smooth normalized asymmetric density for ordinary Y universe in s38. */
function ordinaryYDensity(y: number): number {
  return 0.56 * normalPdf(y, 0.32, 0.16) + 0.44 * normalPdf(y, 0.66, 0.17);
}

/** Smooth normalized conditional density bell/hump on [0, x] for s38 conceptual shift. */
function condYDensity(y: number): number {
  return 0.64 * normalPdf(y, 0.24, 0.085) + 0.36 * normalPdf(y, 0.42, 0.095);
}

// ============================================================================
// ACT 5 SCENES — TSITSIKLIS'S GRAND BROKEN STICK SYNTHESIS (s33 .. s40)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s33: Breaking a Stick of Length l
  // frames=3993, speechFrames=3954, holdFrames=0, maxAnimFinish<=3939
  // --------------------------------------------------------------------------
  s33_broken_stick_first_break: (g, b) => {
    const intro = b.intro(0.5);
    const tTitle = onAt(b, 498, 56); // 503: "broken stick problem"
    const tIconJoint = onAt(b, 622, 46); // 625: "joint densities"
    const tIconCond = onAt(b, 696, 46); // 698: "conditional densities"
    const tIconMarg = onAt(b, 790, 46); // 793: "marginals"
    const tIconExp = onAt(b, 845, 46); // 845: "expectations"
    const tIconsOut = offAt(b, 1005, 46); // fade out cleanly before physical stick at 1058

    const tStick = onAt(b, 1090, 68); // 1093..1153: "slender physical stick"
    const tLenL = onAt(b, 1218, 56); // 1220..1238: "length l"
    const tAxis0L = onAt(b, 1348, 62); // 1351..1483: "horizontal axis from zero to l"
    const tScan = onAt(b, 1558, 168); // 1559..1726: "snap this stick once at a completely random point"
    const tSnap = onAt(b, 1730, 74); // 1730: "point along its span" -> clean snap & drift!
    const tSpark = onAt(b, 1726, 78); // crisp transient fracture flash
    const tXMark = onAt(b, 1898, 56); // 1904..1942: "capital X"

    const tUniform = onAt(b, 2285, 68); // 2290: "Uniform distribution over zero to l"
    const tSlab = onAt(b, 2655, 76); // 2665..2724: "flat horizontal slab standing above zero to l"
    const tArea = onAt(b, 2945, 66); // 2957..3012: "area must equal one"
    const tHeight = onAt(b, 3170, 68); // 3174..3281: "slab height locks cleanly to one over l"
    const tOutside = onAt(b, 3342, 64); // 3342..3526: "Outside zero to l the density vanishes identically to zero"
    const tKeepLeft = onAt(b, 3722, 86); // 3727..3911: "keep the left surviving piece of length X" (finishes 3808 << 4283!)

    // Top Hero Header (clean phaseSwap from intro prelude to "The Broken Stick Problem")
    const [preHdrOut, mainHdrIn] = phaseSwap(tTitle);
    if (intro > 0.008 && preHdrOut > 0.008) {
      safeText(g, 'Grand Synthesis', 960, 72, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * preHdrOut,
        weight: 700,
      });
    }
    if (mainHdrIn > 0.008) {
      safeText(g, 'The Broken Stick Problem', 960, 72, 36, 'anchor', {
        color: P.gold,
        a: mainHdrIn,
        weight: 700,
      });
    }

    // Opening Synthesis Prelude (f=622..1051): Four floating mathematical pillars converging into one story
    if (tIconJoint > 0.008 && tIconsOut > 0.008) {
      const icons: {tex: string; label: string; col: string; x: number; t: number}[] = [
        {tex: `f_{X,Y}`, label: 'Joint PDF', col: P.purple, x: 420, t: tIconJoint},
        {tex: `f_{Y|X}`, label: 'Conditional PDF', col: P.green, x: 780, t: tIconCond},
        {tex: `f_X,\\, f_Y`, label: 'Marginals', col: P.cyan, x: 1140, t: tIconMarg},
        {tex: `\\mathbb{E}[Y\\mid X]`, label: 'Expectation', col: P.gold, x: 1500, t: tIconExp},
      ];
      for (const ic of icons) {
        const ai = ic.t * tIconsOut;
        if (ai <= 0.008) continue;
        drawRing(g, ic.x, 385, 62, ic.col, {st: 2.2, a: ai * 0.72, glow: 8});
        g.tex(`\\textcolor{${ic.col}}{${ic.tex}}`, ic.x, 385, 32, 'formula', {a: ai, glow: 8});
        safeText(g, ic.label, ic.x, 476, 22, 'anchor', {color: P.gloss, a: ai * 0.9, weight: 700});
        g.bezier([ic.x, 510], [ic.x, 595], [960, 565], [960, 640], ic.col, {
          st: 2.0,
          a: ai * 0.52,
          t: ic.t,
          glow: 6,
        });
      }
      drawGlowDot(g, 960, 646, 9, P.gold, {a: tIconJoint * tIconsOut * 0.92, glow: 16});
    }

    // --- UPPER PHYSICAL STICK STAGE (x in [310, 1230] = 920px, strictly aligned with lower axis!) ---
    const stickX0 = 310;
    const stickX1 = 1230;
    const stickLen = stickX1 - stickX0; // 920
    const stickY = 258;
    const stickHalfH = 17;
    const uX = 0.62;
    const breakX = stickX0 + stickLen * uX; // 880.4

    if (tStick > 0.008) {
      // Smooth draw-in of the physical stick from left to right
      const curEnd = mix(stickX0 + 28, stickX1, ease(tStick));
      const [wholeA, splitA] = crossfade(tSnap);

      // Unbroken warm golden wooden rod (before snap)
      if (wholeA > 0.008) {
        drawBeveledStick(g, stickX0, curEnd, stickY, stickHalfH, {
          fill: P.gold,
          fill2: P.orange,
          line: P.gold,
          fillAlpha: 0.36,
          a: tStick * wholeA,
          glow: 10,
        });
      }

      // Snapped state: Left surviving piece glows cyan; right discarded fragment drifts & dims!
      if (splitA > 0.008) {
        const keepBoost = mix(1.0, 1.15, tKeepLeft);
        drawBeveledStick(g, stickX0, breakX - 3, stickY, stickHalfH, {
          fill: P.cyan,
          fill2: P.blue,
          line: P.lightCyan,
          fillAlpha: clamp(0.32 * keepBoost),
          a: splitA,
          glow: mix(10, 16, tKeepLeft),
          rightJagged: true,
        });

        const driftT = ease(tSnap);
        const keepFade = mix(0.46, 0.16, ease(tKeepLeft));
        const rightDx = mix(6, 38, driftT) + mix(0, 26, ease(tKeepLeft));
        const rightDy = mix(0, 16, driftT) + mix(0, 12, ease(tKeepLeft));
        const rightAng = mix(0, 0.055, driftT) + mix(0, 0.03, ease(tKeepLeft));
        drawBeveledStick(g, breakX + 4, stickX1, stickY, stickHalfH, {
          fill: P.axis,
          fill2: P.axis,
          line: P.gloss,
          fiberColor: P.axis,
          fillAlpha: 0.24,
          a: splitA * keepFade,
          glow: 0,
          leftJagged: true,
          dx: rightDx,
          dy: rightDy,
          angle: rightAng,
          pivotX: breakX + 4,
          pivotY: stickY,
          main: false,
        });
      }

      // Random break cursor sweeping before landing at uX = 0.62
      const aCursor = tScan * offAt(b, 1732, 24);
      if (aCursor > 0.008) {
        const scanU =
          tScan < 0.45
            ? mix(0.28, 0.78, ease(tScan / 0.45))
            : mix(0.78, uX, ease((tScan - 0.45) / 0.55));
        const sx = stickX0 + stickLen * scanU;
        g.line([sx, stickY - 36, sx, stickY + 36], P.cyan, 2.8, aCursor * 0.92, false, false, true, 10);
        drawGlowDot(g, sx, stickY, 6.5, P.cyan, {a: aCursor, glow: 12});
      }

      // Transient luminous fracture spark at snap moment
      if (tSpark > 0.008 && tSpark < 0.992) {
        drawFractureSpark(g, breakX, stickY, tSpark, P.cyan, 1);
      }
    }

    // Top Length Brace above stick: cleanly phaseSwaps from full length "l" -> surviving piece "X"
    const [topLOut, topXIn] = phaseSwap(tKeepLeft);
    if (tLenL > 0.008 && topLOut > 0.008) {
      const aL = tLenL * topLOut;
      drawBrace(g, stickX0, stickX1, stickY - 30, {dir: 'up', depth: 18, color: P.gold, st: 2.3, a: aL, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{\\ell}`, (stickX0 + stickX1) * 0.5, stickY - 72, 34, 'formula', {
        a: aL,
        glow: 8,
      });
    }
    if (topXIn > 0.008) {
      drawBrace(g, stickX0, breakX - 3, stickY - 30, {dir: 'up', depth: 18, color: P.cyan, st: 2.6, a: topXIn, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{X}\\;\\text{ (Surviving Piece)}`, (stickX0 + breakX) * 0.5, stickY - 72, 26, 'formula', {
        color: P.lightCyan,
        a: topXIn,
        glow: 8,
      });
    }

    // Horizontal Stick Coordinate Rail [0, l] directly underneath stick
    if (tAxis0L > 0.008) {
      const railY = 308;
      g.line([stickX0 - 44, railY, stickX1 + 60, railY], P.gloss, 2.0, tAxis0L * 0.85, true, false);
      g.line([stickX0, railY - 6, stickX0, railY + 6], P.gloss, 2.0, tAxis0L * 0.9);
      g.line([stickX1, railY - 6, stickX1, railY + 6], P.gloss, 2.0, tAxis0L * 0.9);
      g.tex(`0`, stickX0, railY + 30, 24, 'formula', {color: P.gloss, a: tAxis0L});
      g.tex(`\\ell`, stickX1, railY + 30, 26, 'formula', {color: P.gold, a: tAxis0L});
    }

    // Break Location Marker X
    if (tXMark > 0.008) {
      const railY = 308;
      g.line([breakX, stickY + 20, breakX, railY], P.cyan, 2.4, tXMark * 0.92, false, false, true, 8);
      drawGlowDot(g, breakX, railY, 6, P.cyan, {a: tXMark, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{X}`, breakX, railY + 34, 30, 'formula', {a: tXMark, glow: 10});
    }

    // --- LOWER MARGINAL DENSITY STAGE f_X(x) = 1/l (aligned 1:1 with stick [0, l]!) ---
    const padX = 115; // px beyond 0 and l on each side
    const ax = createAxes2D({
      x0: stickX0 - padX, // 195
      x1: stickX1 + padX, // 1345
      y0: 768,
      y1: 458,
      xRange: [-padX / stickLen, 1 + padX / stickLen],
      yRange: [0, 1.42],
    });

    if (tUniform > 0.008) {
      // Subtle vertical dashed alignment threads connecting stick 0 and l down to PDF axis
      g.line([stickX0, 368, stickX0, ax.y0], P.axis, 1.2, tUniform * 0.42, false, false, true);
      g.line([stickX1, 368, stickX1, ax.y0], P.axis, 1.2, tUniform * 0.42, false, false, true);

      // Axes drawn cleanly with custom origin at x = 0!
      const ox = ax.px(0);
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, tUniform * 0.92, true, true);
      g.line([ox, ax.y0, ox, ax.y1 - 18], P.gloss, 2.4, tUniform * 0.92, true, true);
      g.tex(`x`, ax.x1 + 42, ax.y0, 26, 'formula', {color: P.gloss, a: tUniform});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ox - 12, ax.y1 - 44, 28, 'formula', {a: tUniform, glow: 6});

      // Ticks 0 and l on lower axis
      g.line([ox, ax.y0 - 5, ox, ax.y0 + 6], P.gloss, 2.0, tUniform * 0.9);
      g.line([stickX1, ax.y0 - 5, stickX1, ax.y0 + 6], P.gloss, 2.0, tUniform * 0.9);
      g.tex(`0`, ox, ax.y0 + 30, 24, 'formula', {color: P.gloss, a: tUniform});
      g.tex(`\\ell`, stickX1, ax.y0 + 30, 26, 'formula', {color: P.gold, a: tUniform});
    }

    // Flat Cyan Density Slab f_X(x) = 1/l
    if (tSlab > 0.008) {
      const slabH = ease(tSlab);
      drawUniformSlab(g, ax, 0, 1, slabH, P.cyan, {
        fill2: P.blue,
        fillAlpha: mix(0.24, 0.30, tArea),
        a: tSlab,
        st: 4.0,
        glow: 12,
      });
      // Solid endpoint dots at (0, 1/l) and (l, 1/l)
      drawGlowDot(g, ax.px(0), ax.py(slabH), 5.5, P.cyan, {a: tSlab, glow: 10});
      drawGlowDot(g, ax.px(1), ax.py(slabH), 5.5, P.cyan, {a: tSlab, glow: 10});
    }

    // Vertical probe down from X into the slab once kept
    if (tKeepLeft > 0.008) {
      g.line([breakX, 376, breakX, ax.y0], P.cyan, 2.0, tKeepLeft * 0.72, false, false, true, 6);
      drawGlowDot(g, breakX, ax.y0, 5.5, P.cyan, {a: tKeepLeft, glow: 10});
    }

    // Area = 1 centered cleanly inside the left portion of the flat slab (clear of X drop probe!)
    if (tArea > 0.008) {
      g.tex(
        `\\text{Area} = \\textcolor{${P.gold}}{\\ell} \\cdot \\textcolor{${P.cyan}}{\\frac{1}{\\ell}} = \\textcolor{${P.gold}}{1}`,
        (stickX0 + breakX) * 0.5,
        (ax.y0 + ax.py(1)) * 0.5,
        32,
        'formula',
        {color: P.white, a: clamp(tArea * 1.4), write: tArea, glow: 8},
      );
    }

    // Height 1/l tick on the left y-axis
    if (tHeight > 0.008) {
      const y1l = ax.py(1);
      g.line([ax.px(0) - 7, y1l, ax.px(0) + 7, y1l], P.cyan, 2.4, tHeight * 0.95);
      g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{\\ell}}`, ax.px(0) - 42, y1l, 28, 'formula', {
        a: tHeight,
        glow: 8,
      });
    }

    // Vanishing Zero Tails outside [0, l]
    if (tOutside > 0.008) {
      g.line([ax.x0 + 8, ax.y0, ax.px(0) - 8, ax.y0], P.coral, 3.6, tOutside * 0.92, false, false, false, 8);
      g.line([ax.px(1) + 8, ax.y0, ax.x1 + 2, ax.y0], P.coral, 3.6, tOutside * 0.92, false, false, false, 8);
      drawRing(g, ax.px(0), ax.y0, 5.5, P.coral, {st: 2.2, a: tOutside, glow: 4});
      drawRing(g, ax.px(1), ax.y0, 5.5, P.coral, {st: 2.2, a: tOutside, glow: 4});
      g.tex(`\\textcolor{${P.coral}}{0}`, (ax.x0 + ax.px(0)) * 0.5, ax.y0 - 26, 24, 'formula', {a: tOutside});
      g.tex(`\\textcolor{${P.coral}}{0}`, (ax.px(1) + ax.x1) * 0.5 + 14, ax.y0 - 26, 24, 'formula', {a: tOutside});
    }

    // --- RIGHT MATHEMATICAL LEDGER (x = 1625, pure floating g.tex, ZERO boxes!) ---
    const rx = 1625;
    if (tUniform > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X} \\sim \\mathrm{Uniform}[0, \\textcolor{${P.gold}}{\\ell}]`,
        rx,
        286,
        32,
        'formula',
        {color: P.white, a: clamp(tUniform * 1.4), write: tUniform, glow: 8},
      );
    }
    if (tHeight > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\begin{cases} \\textcolor{${P.cyan}}{\\tfrac{1}{\\ell}}, & 0 \\le x \\le \\ell \\\\[6pt] \\textcolor{${P.coral}}{0}, & \\text{otherwise} \\end{cases}`,
        rx,
        482,
        30,
        'formula',
        {color: P.white, a: clamp(tHeight * 1.4), write: tHeight, glow: 8},
      );
    }
    if (tKeepLeft > 0.008) {
      g.tex(
        `\\text{Second break on } \\textcolor{${P.cyan}}{[0,\\, X]}`,
        rx,
        686,
        30,
        'formula',
        {color: P.gloss, a: clamp(tKeepLeft * 1.4), write: tKeepLeft, glow: 6},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s34: The Second Break Conditioned on X = x
  // frames=3876, speechFrames=3837, holdFrames=0, maxAnimFinish<=3822
  // --------------------------------------------------------------------------
  s34_second_break_conditional: (g, b) => {
    const intro = b.intro(0.5);
    const tRevealX = onAt(b, 306, 62); // 306..455: "X landed at a specific location little x"
    const tHoldSeg = onAt(b, 572, 60); // 568..739: "holding a surviving stick from 0 to little x"
    const tScanY = onAt(b, 845, 165); // 841..1010: "break this surviving piece a second time at random"
    const tSnapY = onAt(b, 1020, 68); // 1028..1056: "random point"
    const tSparkY = onAt(b, 1018, 76); // emerald fracture spark
    const tYLabel = onAt(b, 1205, 56); // 1207..1235: "capital Y"
    const tRangeY = onAt(b, 1500, 66); // 1500..1638: "Y must fall inside 0 to little x"
    const tUnifY = onAt(b, 2092, 68); // 2093..2250: "Y is Uniform across 0 to x"
    const tCondSlab = onAt(b, 2418, 76); // 2417..2659: "conditional density f_{Y|X}(y|x) equals 1/x on 0 to x"
    const tZeroOut = onAt(b, 2785, 62); // 2788..2988: "vanishes identically to zero everywhere outside"

    // Dynamic inverse scaling: widens gently first (0.62 -> 0.84), then shrinks tightly (0.84 -> 0.24) as height 1/x surges!
    const tWiden = onAt(b, 3080, 145); // 3077..3225: "Notice the vivid inverse scaling"
    const tShrink = onAt(b, 3238, 330); // 3244..3568: "when x is small... stub shrinks tightly, height 1/x surges skyward"
    const tAreaLock = onAt(b, 3695, 66); // 3715..3810: "so area stays locked at one" (finishes 3761 << 3822!)

    const xVal = mix(mix(0.62, 0.84, ease(tWiden)), 0.24, ease(tShrink));
    const yVal = xVal * 0.44;
    const condH = 1 / xVal; // 1.61 -> 1.19 -> 4.17 (strictly inside yRange [0, 4.7]!)

    // Top Hero Header
    safeText(g, 'Conditioning on the First Break', 960, 72, 36, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // --- UPPER STICK STAGE (x in [240, 1140] = 900px, aligned 1:1 with conditional y-axis below) ---
    const stickX0 = 240;
    const stickX1 = 1140;
    const stickSpan = stickX1 - stickX0; // 900
    const stickY = 236;
    const stickH = 16;
    const xPx = stickX0 + stickSpan * xVal;
    const yPx = stickX0 + stickSpan * yVal;

    // Ghost outline of full [0, l] span & discarded piece [x, l]
    if (intro > 0.008) {
      g.line([stickX0, stickY + 46, stickX1 + 42, stickY + 46], P.gloss, 2.0, intro * 0.82, true, false);
      g.line([stickX0, stickY + 40, stickX0, stickY + 52], P.gloss, 2.0, intro * 0.85);
      g.line([stickX1, stickY + 40, stickX1, stickY + 52], P.gloss, 2.0, intro * 0.85);
      g.tex(`0`, stickX0, stickY + 74, 24, 'formula', {color: P.gloss, a: intro});
      g.tex(`\\ell`, stickX1, stickY + 74, 26, 'formula', {color: P.gloss, a: intro * 0.72});

      // Dimmed discarded right piece [x, l]
      if (stickX1 - xPx > 28) {
        drawBeveledStick(g, xPx + 14, stickX1, stickY, stickH, {
          fill: P.axis,
          fill2: P.axis,
          line: P.axis,
          fiberColor: P.axis,
          fillAlpha: 0.14,
          a: intro * 0.35,
          glow: 0,
          leftJagged: true,
          main: false,
        });
      }

      // Surviving stick [0, x]: splits softly at Y on tSnapY
      const [pre2A, post2A] = crossfade(tSnapY);
      if (pre2A > 0.008) {
        drawBeveledStick(g, stickX0, xPx, stickY, stickH, {
          fill: P.cyan,
          fill2: P.blue,
          line: P.lightCyan,
          fillAlpha: 0.34,
          a: intro * pre2A,
          glow: 10,
          rightJagged: true,
        });
      }
      if (post2A > 0.008) {
        // Left of second break [0, Y]: emerald glow
        drawBeveledStick(g, stickX0, yPx - 2, stickY, stickH, {
          fill: P.green,
          fill2: P.cyan,
          line: P.green,
          fillAlpha: 0.36,
          a: post2A,
          glow: 12,
          rightJagged: true,
        });
        // Right portion of surviving piece [Y, x]: cyan glow (stays inline to show total span [0, x])
        drawBeveledStick(g, yPx + 3, xPx, stickY, stickH, {
          fill: P.cyan,
          fill2: P.blue,
          line: P.lightCyan,
          fillAlpha: 0.24,
          a: post2A * 0.86,
          glow: 6,
          leftJagged: true,
          rightJagged: true,
        });
      }
    }

    // Scanning cursor for 2nd break inside [0, x]
    const aScan2 = tScanY * offAt(b, 1022, 24);
    if (aScan2 > 0.008) {
      const u2 = tScanY < 0.5 ? mix(0.18, 0.78, ease(tScanY * 2)) : mix(0.78, 0.44, ease((tScanY - 0.5) * 2));
      const sx = stickX0 + (xPx - stickX0) * u2;
      g.line([sx, stickY - 30, sx, stickY + 30], P.green, 2.8, aScan2 * 0.94, false, false, true, 10);
      drawGlowDot(g, sx, stickY, 6, P.green, {a: aScan2, glow: 12});
    }
    if (tSparkY > 0.008 && tSparkY < 0.992) {
      drawFractureSpark(g, yPx, stickY, tSparkY, P.green, 1);
    }

    // Given X = x vertical anchor + top brace [0, x]
    if (tRevealX > 0.008) {
      g.line([xPx, stickY - 22, xPx, stickY + 46], P.cyan, 2.6, tRevealX * 0.94, false, false, false, 8);
      drawGlowDot(g, xPx, stickY + 46, 6, P.cyan, {a: tRevealX, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{x}`, xPx, stickY + 74, 28, 'formula', {a: tRevealX, glow: 8});
    }
    if (tHoldSeg > 0.008) {
      drawBrace(g, stickX0, xPx, stickY - 28, {dir: 'up', depth: 16, color: P.cyan, st: 2.2, a: tHoldSeg, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{[0,\\, x]}`, (stickX0 + xPx) * 0.5, stickY - 68, 28, 'formula', {
        a: tHoldSeg,
        glow: 6,
      });
    }
    if (tYLabel > 0.008) {
      g.line([yPx, stickY + 18, yPx, stickY + 46], P.green, 2.4, tYLabel * 0.92, false, false, true, 8);
      drawGlowDot(g, yPx, stickY + 46, 5.5, P.green, {a: tYLabel, glow: 10});
      g.tex(`\\textcolor{${P.green}}{Y}`, yPx, stickY + 74, 28, 'formula', {a: tYLabel, glow: 10});
    }

    // --- LOWER DYNAMIC CONDITIONAL DENSITY STAGE f_{Y|X}(y | x) = 1/x ---
    const ax = createAxes2D({
      x0: stickX0,
      x1: stickX1,
      y0: 766,
      y1: 392,
      xRange: [0, 1],
      yRange: [0, 4.75],
    });

    if (tRangeY > 0.008) {
      // Subtle vertical guide linking surviving stick's right edge x down into the conditional axis
      g.line([xPx, stickY + 96, xPx, ax.y0], P.cyan, 1.5, tRangeY * 0.45, false, false, true);

      drawAxes2D(g, ax, {
        a: tRangeY * 0.92,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
      });
      g.tex(`y`, ax.x1 + 36, ax.y0, 26, 'formula', {color: P.gloss, a: tRangeY});
      g.tex(`\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}`, ax.x0 + 82, ax.y1 - 30, 26, 'formula', {
        a: tRangeY,
        glow: 6,
      });
      g.tex(`0`, ax.px(0), ax.y0 + 30, 24, 'formula', {color: P.gloss, a: tRangeY});
      g.tex(`\\ell`, ax.px(1), ax.y0 + 30, 26, 'formula', {color: P.gloss, a: tRangeY * 0.72});
      g.line([ax.px(1), ax.y0 - 5, ax.px(1), ax.y0 + 6], P.gloss, 1.8, tRangeY * 0.75);
      // Dynamic x tick along y-axis baseline
      g.line([xPx, ax.y0 - 6, xPx, ax.y0 + 7], P.cyan, 2.4, tRangeY * 0.95);
      g.tex(`\\textcolor{${P.cyan}}{x}`, xPx, ax.y0 + 30, 28, 'formula', {a: tRangeY, glow: 8});
    }

    // Dynamic Area-Locked Emerald Conditional Plateau (height = 1/x, base = x, Area = 1 ALWAYS!)
    if (tCondSlab > 0.008) {
      const hCur = condH * ease(tCondSlab);
      const yTop = ax.py(hCur);
      drawUniformSlab(g, ax, 0, xVal, hCur, P.green, {
        fill2: P.cyan,
        fillAlpha: mix(0.24, 0.34, tAreaLock),
        a: tCondSlab,
        st: 4.2,
        glow: 14,
      });
      drawGlowDot(g, ax.px(0), yTop, 5.5, P.green, {a: tCondSlab, glow: 10});
      drawGlowDot(g, xPx, yTop, 5.5, P.green, {a: tCondSlab, glow: 10});

      // Live height tick 1/x on the vertical axis (moves smoothly < 2px/frame)
      g.line([ax.x0 - 8, yTop, ax.x0 + 6, yTop], P.green, 2.6, tCondSlab * 0.95);
      g.tex(`\\textcolor{${P.green}}{\\frac{1}{x}}`, ax.x0 - 44, yTop, 30, 'formula', {
        a: tCondSlab,
        glow: 10,
      });

      // Floating Area = 1 badge glides smoothly outside the plateau as x shrinks (zero jump!)
      const narrowBlend = ease(clamp((320 - (xPx - ax.x0)) / 100));
      const labelX = mix((ax.x0 + xPx) * 0.5, xPx + 114, narrowBlend);
      const labelY = mix((yTop + ax.y0) * 0.5, mix(yTop, ax.y0, 0.44), narrowBlend);
      g.tex(`\\text{Area} = \\textcolor{${P.gold}}{1}`, labelX, labelY, 28, 'formula', {
        color: P.white,
        a: tCondSlab,
        glow: mix(6, 14, tAreaLock),
      });

      // Upward surge arrow indicator when x shrinks tightly!
      if (tShrink > 0.08) {
        const aSurge = ease((tShrink - 0.08) / 0.35);
        const arrX = xPx + 34;
        const arrY0 = ax.py(1.4);
        const arrY1 = Math.max(ax.y1 + 12, yTop + 12);
        if (arrY0 - arrY1 > 34) {
          g.line([arrX, arrY0, arrX, arrY1], P.gold, 3.0, aSurge * 0.92, true, false, false, 10);
        }
      }
    }

    // Zero tail outside surviving piece (y > x)
    if (tZeroOut > 0.008) {
      g.line([xPx + 8, ax.y0, ax.x1, ax.y0], P.coral, 3.6, tZeroOut * 0.92, false, false, false, 8);
      drawRing(g, xPx, ax.y0, 5.5, P.coral, {st: 2.2, a: tZeroOut, glow: 4});
      if (ax.x1 - xPx > 95) {
        g.tex(`\\textcolor{${P.coral}}{0}`, (xPx + ax.x1) * 0.5, ax.y0 - 26, 24, 'formula', {a: tZeroOut});
      }
    }

    // --- RIGHT MATHEMATICAL STAGE (x = 1545, zero boxes!) ---
    const rx = 1545;
    if (tRevealX > 0.008) {
      g.tex(`\\text{Given: }\\; \\textcolor{${P.cyan}}{X = x} \\in (0, \\ell]`, rx, 200, 30, 'formula', {
        color: P.white,
        a: clamp(tRevealX * 1.4),
        write: tRevealX,
        glow: 8,
      });
    }
    if (tUnifY > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{Y} \\mid (\\textcolor{${P.cyan}}{X = x}) \\sim \\mathrm{Uniform}[0, \\textcolor{${P.cyan}}{x}]`,
        rx,
        326,
        28,
        'formula',
        {color: P.white, a: clamp(tUnifY * 1.4), write: tUnifY, glow: 8},
      );
    }
    if (tCondSlab > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)} = \\begin{cases} \\textcolor{${P.green}}{\\tfrac{1}{x}}, & 0 \\le y \\le x \\\\[6pt] \\textcolor{${P.coral}}{0}, & \\text{otherwise} \\end{cases}`,
        rx,
        504,
        30,
        'formula',
        {color: P.white, a: clamp(tCondSlab * 1.4), write: tCondSlab, glow: 8},
      );
    }
    if (tWiden > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{x} \\downarrow \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\frac{1}{x}} \\uparrow`,
        rx,
        668,
        34,
        'formula',
        {color: P.gold, a: clamp(tWiden * 1.4), write: tWiden, glow: 8},
      );
    }
    if (tAreaLock > 0.008) {
      g.tex(
        `\\text{Area} = \\textcolor{${P.cyan}}{x} \\cdot \\textcolor{${P.green}}{\\frac{1}{x}} = \\textcolor{${P.gold}}{1}`,
        rx,
        782,
        34,
        'formula',
        {color: P.white, a: clamp(tAreaLock * 1.4), write: tAreaLock, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s35: Continuous Multiplication Rule
  // frames=3776, speechFrames=3737, holdFrames=0, maxAnimFinish<=3722
  // --------------------------------------------------------------------------
  s35_continuous_multiplication: (g, b) => {
    const intro = b.intro(0.5);
    const tIng1 = onAt(b, 208, 66); // 212..354: "marginal density f_X(x) = 1/l"
    const tIng2 = onAt(b, 418, 66); // 421..706: "conditional density f_{Y|X}(y|x) = 1/x"
    const tCombine = onAt(b, 808, 76); // 811..1106: "combine them into the joint density f_{X,Y}(x,y)"
    const tRatio = onAt(b, 1306, 72); // 1310..1664: "defined conditional density as a ratio"
    const tMoveArc = onAt(b, 1697, 70); // 1697: "Rearranging that definition"
    const tMultSwap = onAt(b, 1892, 76); // 1895..1974: "Continuous Multiplication Rule"
    const tDiscrete = onAt(b, 2634, 68); // 2639..2700: "discrete multiplication rule"
    const tPtoF = onAt(b, 2838, 72); // 2844..3013: "turning PMFs into continuous density functions"
    const tSubSwap = onAt(b, 3098, 72); // 3106..3329: "Multiplying 1/l by 1/x yields 1/(lx)"
    const tYNote = onAt(b, 3440, 74); // 3445..3706: "y never appears in 1/(lx), yet y still governs..." (finishes 3514 << 3722!)

    // Top Hero Header (clean phaseSwap to "Continuous Multiplication Rule")
    const [hdrOut, hdrIn] = phaseSwap(tMultSwap);
    if (intro > 0.008 && hdrOut > 0.008) {
      safeText(g, 'Combining Marginal & Conditional', 960, 68, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (hdrIn > 0.008) {
      safeText(g, 'Continuous Multiplication Rule', 960, 68, 36, 'anchor', {
        color: P.gold,
        a: hdrIn,
        weight: 700,
      });
    }

    // --- UPPER TWIN GEOMETRIC DENSITY SILHOUETTES (ZERO BOXES!) ---
    // Left Ingredient: Cyan Flat Slab f_X(x) = 1/l
    const axL = createAxes2D({x0: 170, x1: 540, y0: 274, y1: 146, xRange: [0, 1.15], yRange: [0, 1.4]});
    if (tIng1 > 0.008) {
      drawAxes2D(g, axL, {a: tIng1 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
      drawUniformSlab(g, axL, 0, 1, ease(tIng1), P.cyan, {fill2: P.blue, fillAlpha: 0.28, a: tIng1, st: 3.4, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x) = \\frac{1}{\\ell}}`, 355, 326, 32, 'formula', {
        a: clamp(tIng1 * 1.4),
        write: tIng1,
        glow: 8,
      });
    }

    // Right Ingredient: Emerald Taller Conditional Slab f_{Y|X}(y|x) = 1/x
    const axR = createAxes2D({x0: 1380, x1: 1750, y0: 274, y1: 146, xRange: [0, 1.15], yRange: [0, 2.2]});
    if (tIng2 > 0.008) {
      drawAxes2D(g, axR, {a: tIng2 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
      drawUniformSlab(g, axR, 0, 0.58, 1.72 * ease(tIng2), P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        a: tIng2,
        st: 3.4,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.green}}{f_{Y|X}(y\\mid x) = \\frac{1}{x}}`, 1565, 326, 32, 'formula', {
        a: clamp(tIng2 * 1.4),
        write: tIng2,
        glow: 8,
      });
    }

    // Curved Luminous Energy Ribbons converging into Center Joint Crest
    if (tCombine > 0.008) {
      g.bezier([565, 224], [695, 224], [765, 240], [878, 240], P.cyan, {
        st: 3.0,
        a: tCombine * 0.88,
        t: tCombine,
        arrow: true,
        glow: 8,
      });
      g.bezier([1355, 224], [1225, 224], [1155, 240], [1042, 240], P.green, {
        st: 3.0,
        a: tCombine * 0.88,
        t: tCombine,
        arrow: true,
        glow: 8,
      });
      drawRing(g, 960, 240, 68, P.purple, {st: 2.6, a: tCombine * 0.85, glow: 12});
      g.tex(`\\textcolor{${P.purple}}{f_{X,Y}(x,y)}`, 960, 240, 30, 'formula', {
        a: clamp(tCombine * 1.4),
        write: tCombine,
        glow: 10,
      });
    }

    // --- CENTER HERO ALGEBRAIC MORPH (y = 492, strict mutually exclusive phaseSwap!) ---
    const [ratioOut, multIn] = phaseSwap(tMultSwap);
    if (tRatio > 0.008 && ratioOut > 0.008) {
      const aR = tRatio * ratioOut;
      safeText(g, 'Conditional Density Definition', 960, 398, 24, 'anchor', {
        color: P.gloss,
        a: aR * 0.9,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)} = \\frac{\\textcolor{${P.purple}}{f_{X,Y}(x,y)}}{\\textcolor{${P.cyan}}{f_X(x)}}`,
        960,
        494,
        48,
        'formula',
        {color: P.white, a: clamp(tRatio * 1.4) * ratioOut, write: tRatio, glow: 10},
      );
      // Curved cross-multiply indicator arc sweeping denominator f_X(x) leftward
      if (tMoveArc > 0.008) {
        drawCalloutArc(g, [1068, 548], [800, 526], {
          bend: 0.34,
          color: P.cyan,
          st: 2.8,
          a: tMoveArc * ratioOut * 0.92,
          t: tMoveArc,
          glow: 10,
        });
      }
    }

    if (multIn > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}`,
        960,
        494,
        52,
        'formula',
        {color: P.white, a: multIn, glow: 12},
      );
    }

    // --- LOWER SLOT (y = 678): Clean phaseSwap from Discrete Mirror (p -> f) -> Broken Stick Product (1/lx) ---
    const [discOut, subIn] = phaseSwap(tSubSwap);
    if (tDiscrete > 0.008 && discOut > 0.008) {
      const aD = tDiscrete * discOut;
      safeText(g, 'Discrete Twin', 960, 610, 23, 'anchor', {color: P.gloss, a: aD * 0.85, weight: 700});
      g.tex(
        `p_{X,Y}(x,y) = p_X(x)\\,p_{Y|X}(y\\mid x)`,
        960,
        678,
        36,
        'formula',
        {color: P.lightCyan, a: clamp(tDiscrete * 1.4) * discOut, write: tDiscrete, glow: 6},
      );

      // Direct p -> f transformation arrows rising up into the continuous rule
      if (tPtoF > 0.008) {
        const aP = tPtoF * discOut;
        const xCols = [738, 922, 1106];
        for (const xc of xCols) {
          g.line([xc, 636, xc, 554], P.gold, 2.2, aP * 0.82, true, false, true, 6);
        }
        g.tex(`\\textcolor{${P.gold}}{p \\;\\longrightarrow\\; f}`, 1365, 596, 30, 'formula', {
          a: aP,
          glow: 8,
        });
      }
    }

    if (subIn > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{\\frac{1}{\\ell}} \\cdot \\textcolor{${P.green}}{\\frac{1}{x}} = \\textcolor{${P.gold}}{\\frac{1}{\\ell x}}`,
        960,
        668,
        50,
        'formula',
        {color: P.white, a: subIn, glow: 12},
      );
    }

    // Crucial Domain Teaser beneath 1/(lx) (y <= 822 << 890!)
    if (tYNote > 0.008) {
      drawBrace(g, 1158, 1236, 738, {dir: 'down', depth: 14, color: P.gold, st: 2.2, a: tYNote, glow: 8});
      safeText(g, 'No y in formula — yet y defines the domain', 960, 804, 26, 'anchor', {
        color: P.gold,
        a: tYNote,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s36: INTERACTIVE QUESTION HOLD #2 — Where Does 1/(lx) Live?
  // kind="question", frames=3385, speechFrames=3385, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (3370) via bLock -> 0 shimmer!
  // - (880..1040, 770..885) stays 100% SPOTLESS #000000 for 3.0s gold arc!
  // - Neutral parity across (A)/(B)/(C): ZERO spoiler of which zone is right!
  // --------------------------------------------------------------------------
  s36_stick_domain_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3370: frozen bit-identically across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tFormula = onAt(bLock, 88, 62); // 91..149: "one over l x"
    const tWarn = onAt(bLock, 275, 58); // 278..305: "crucial warning"
    const tSquare = onAt(bLock, 634, 68); // 637..750: "whole square 0 to l squared"
    const tPairs = onAt(bLock, 1065, 62); // 1069..1163: "possible pairs x and y"
    const tDiag = onAt(bLock, 1648, 74); // 1649..1817: "split cleanly by the diagonal line y equals x"
    const tBreakHints = onAt(bLock, 1890, 68); // 1891..2272: "first break x in [0,l], second break y in [0,x]"
    const tPromptSwap = onAt(bLock, 2354, 60); // 2354: "Pause for three seconds and pinpoint..."

    const tCandA = onAt(bLock, 2772, 54); // 2777..2798: "entire square"
    const tCandB = onAt(bLock, 2855, 56); // 2858..3077: "lower triangle 0 <= y <= x <= l"
    const tCandC = onAt(bLock, 3142, 58); // 3146..3362: "upper triangle 0 <= x <= y <= l" (finishes 3200 << 3370!)

    // Gentle transient spotlight as each candidate is named, settling to EQUAL neutral state by f=3355 <= 3370!
    const pulseA = onAt(bLock, 2772, 24) * offAt(bLock, 2845, 30);
    const pulseB = onAt(bLock, 2855, 28) * offAt(bLock, 3095, 36);
    const pulseC = onAt(bLock, 3142, 28) * offAt(bLock, 3315, 38); // finishes 3353 << 3370!

    // Top Header Slot (y = 74): smoothly swaps warning -> interactive question prompt
    const [hdrOut, hdrIn] = phaseSwap(tPromptSwap);
    if (intro > 0.008 && hdrOut > 0.008) {
      safeText(g, 'Crucial Domain Warning', 960, 74, 34, 'anchor', {
        color: P.gold,
        a: intro * hdrOut * mix(0.65, 1.0, tWarn),
        weight: 700,
      });
    }
    if (hdrIn > 0.008) {
      safeText(g, 'Which region carries nonzero density?', 960, 74, 36, 'anchor', {
        color: P.gold,
        a: hdrIn,
        weight: 700,
      });
    }

    // --- LEFT COORDINATE SQUARE [0, l]^2 (x in [230, 730], y in [180, 680]: FAR clear of (880..1040, 770..885)!) ---
    const ax = createAxes2D({
      x0: 230,
      x1: 730,
      y0: 680,
      y1: 180,
      xRange: [0, 1],
      yRange: [0, 1],
    });
    const x0 = ax.px(0);
    const x1 = ax.px(1);
    const y0 = ax.py(0);
    const y1 = ax.py(1);

    if (tSquare > 0.008) {
      // Candidate (A) Full Square neutral subtle tint (pulses briefly when (A) spoken, settles equally!)
      const aFullTint = tCandA * mix(0.06, 0.16, pulseA);
      if (aFullTint > 0.005) {
        g.poly(
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ],
          {fill: P.lightCyan, fillAlpha: aFullTint, a: 1, st: 0, main: false},
        );
      }

      // Candidate (B) Lower Triangle neutral violet tint (equal settled alpha = 0.20!)
      if (tCandB > 0.008) {
        g.poly(
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
          ],
          {
            fill: P.purple,
            fillAlpha: mix(0.20, 0.34, pulseB),
            a: tCandB,
            st: 0,
            main: false,
          },
        );
      }

      // Candidate (C) Upper Triangle neutral cyan tint (equal settled alpha = 0.20 — NO coral spoiler!)
      if (tCandC > 0.008) {
        g.poly(
          [
            [x0, y0],
            [x0, y1],
            [x1, y1],
          ],
          {
            fill: P.cyan,
            fillAlpha: mix(0.20, 0.34, pulseC),
            a: tCandC,
            st: 0,
            main: false,
          },
        );
      }

      // Clean coordinate axes + square perimeter (4 lines, ZERO g.rect!, smooth dual-layer crossfade)
      drawAxes2D(g, ax, {a: tSquare * 0.94, xTicks: [], yTicks: [], gridAlpha: 0});
      const [bCyanA, bGoldA] = crossfade(pulseA);
      if (bCyanA > 0.008) {
        g.line([x0, y1, x1, y1], P.lightCyan, 2.0, tSquare * 0.85 * bCyanA, false, false, false, 4);
        g.line([x1, y0, x1, y1], P.lightCyan, 2.0, tSquare * 0.85 * bCyanA, false, false, false, 4);
      }
      if (bGoldA > 0.008) {
        g.line([x0, y1, x1, y1], P.gold, 3.4, tSquare * 0.96 * bGoldA, false, false, false, 14);
        g.line([x1, y0, x1, y1], P.gold, 3.4, tSquare * 0.96 * bGoldA, false, false, false, 14);
      }
      if (tCandA > 0.008) {
        g.line([x0, y0, x1, y0], P.lightCyan, 2.4, tCandA * mix(0.35, 0.95, pulseA), false, false, false, 6);
        g.line([x0, y0, x0, y1], P.lightCyan, 2.4, tCandA * mix(0.35, 0.95, pulseA), false, false, false, 6);
      }

      // Crisp axis symbols & 0, l ticks (all strictly x <= 785 << 880, y <= 730 << 770!)
      g.tex(`x`, x1 + 36, y0, 26, 'formula', {color: P.cyan, a: tSquare});
      g.tex(`y`, x0, y1 - 36, 26, 'formula', {color: P.green, a: tSquare});
      g.tex(`0`, x0 - 20, y0 + 24, 24, 'formula', {color: P.gloss, a: tSquare});
      g.line([x1, y0 - 5, x1, y0 + 6], P.gloss, 2.0, tSquare * 0.9);
      g.line([x0 - 6, y1, x0 + 5, y1], P.gloss, 2.0, tSquare * 0.9);
      g.tex(`\\ell`, x1, y0 + 28, 26, 'formula', {color: P.gold, a: tSquare});
      g.tex(`\\ell`, x0 - 26, y1, 26, 'formula', {color: P.gold, a: tSquare});
    }

    // Diagonal Line y = x splitting the square cleanly
    if (tDiag > 0.008) {
      const dxEnd = mix(x0, x1, ease(tDiag));
      const dyEnd = mix(y0, y1, ease(tDiag));
      g.line([x0, y0, dxEnd, dyEnd], P.white, 3.0, tDiag * 0.94, false, true, true, 8);
      g.tex(`y = x`, x1 + 48, y1 - 10, 26, 'formula', {color: P.white, a: tDiag, glow: 6});
    }

    // Neutral interior zone badges (B) and (C) inside their respective triangles
    if (tCandB > 0.008) {
      const bx = 562;
      const by = 515;
      drawRing(g, bx, by, 24, P.purple, {st: 2.4, a: tCandB * mix(0.85, 1.0, pulseB), glow: mix(6, 14, pulseB)});
      safeText(g, 'B', bx, by, 26, 'anchor', {color: P.white, a: tCandB, weight: 700});
    }
    if (tCandC > 0.008) {
      const cx = 398;
      const cy = 345;
      drawRing(g, cx, cy, 24, P.cyan, {st: 2.4, a: tCandC * mix(0.85, 1.0, pulseC), glow: mix(6, 14, pulseC)});
      safeText(g, 'C', cx, cy, 26, 'anchor', {color: P.white, a: tCandC, weight: 700});
    }
    if (tCandA > 0.008) {
      const axBadgeX = 768;
      const axBadgeY = 250;
      drawRing(g, axBadgeX, axBadgeY, 22, P.lightCyan, {
        st: 2.2,
        a: tCandA * mix(0.82, 1.0, pulseA),
        glow: mix(4, 14, pulseA),
      });
      safeText(g, 'A', axBadgeX, axBadgeY, 24, 'anchor', {color: P.white, a: tCandA, weight: 700});
    }

    // --- RIGHT STAGE (x in [1055, 1845], y in [175, 690] — strictly right of 1040 AND above 770!) ---
    if (tFormula > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.gold}}{\\frac{1}{\\ell x}}`,
        1425,
        214,
        44,
        'formula',
        {color: P.white, a: clamp(tFormula * 1.4), write: tFormula, glow: 10},
      );
    }

    // Subtle domain reminder cleanly phaseSwaps to break-condition constraints at y = 304
    const [pairsOut, hintsIn] = phaseSwap(tBreakHints);
    if (tPairs > 0.008 && pairsOut > 0.008) {
      safeText(g, 'State the exact set of possible (x, y)', 1425, 304, 24, 'anchor', {
        color: P.gloss,
        a: tPairs * pairsOut,
        weight: 700,
      });
    }
    if (hintsIn > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{x \\in [0,\\, \\ell]}, \\qquad \\textcolor{${P.green}}{y \\in [0,\\, x]}`,
        1425,
        304,
        30,
        'formula',
        {color: P.white, a: hintsIn, glow: 6},
      );
    }

    // Three Neutral Candidate Choices (x >= 1085 > 1040, y <= 665 << 770!)
    const optXRing = 1095;
    const optXTex = 1142;

    if (tCandA > 0.008) {
      const yA = 414;
      drawRing(g, optXRing, yA, 22, P.lightCyan, {st: 2.4, a: tCandA, glow: mix(6, 14, pulseA)});
      safeText(g, 'A', optXRing, yA, 24, 'anchor', {color: P.white, a: tCandA, weight: 700});
      g.tex(
        `\\text{Full Square: }\\; [0,\\, \\ell]^2`,
        optXTex,
        yA,
        30,
        'formula',
        {color: P.white, align: 'left', a: clamp(tCandA * 1.4), write: tCandA, glow: mix(4, 10, pulseA)},
      );
    }

    if (tCandB > 0.008) {
      const yB = 532;
      drawRing(g, optXRing, yB, 22, P.purple, {st: 2.4, a: tCandB, glow: mix(6, 14, pulseB)});
      safeText(g, 'B', optXRing, yB, 24, 'anchor', {color: P.white, a: tCandB, weight: 700});
      g.tex(
        `\\text{Lower Triangle: }\\; 0 \\le y \\le x \\le \\ell`,
        optXTex,
        yB,
        30,
        'formula',
        {color: P.white, align: 'left', a: clamp(tCandB * 1.4), write: tCandB, glow: mix(4, 10, pulseB)},
      );
    }

    if (tCandC > 0.008) {
      const yC = 650;
      drawRing(g, optXRing, yC, 22, P.cyan, {st: 2.4, a: tCandC, glow: mix(6, 14, pulseC)});
      safeText(g, 'C', optXRing, yC, 24, 'anchor', {color: P.white, a: tCandC, weight: 700});
      g.tex(
        `\\text{Upper Triangle: }\\; 0 \\le x \\le y \\le \\ell`,
        optXTex,
        yC,
        30,
        'formula',
        {color: P.white, align: 'left', a: clamp(tCandC * 1.4), write: tCandC, glow: mix(4, 10, pulseC)},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s37: HERO 3D cinema3d.ts CURVED RAISED SAIL STAGE
  // frames=3889, speechFrames=3850, holdFrames=0, maxAnimFinish<=3835
  // --------------------------------------------------------------------------
  s37_3d_sail_surface: (g, b) => {
    const intro = b.intro(0.5);
    const tResolve = onAt(b, 192, 68); // 198..562: "lower triangle where 0 <= y <= x <= l"
    const tKillUpper = onAt(b, 952, 74); // 956..1264: "upper triangle above y=x is impossible and carries zero density"
    const tUpperOut = offAt(b, 1300, 50); // dissolve coral stamp smoothly before 3D tilt

    const tLift = onAt(b, 1364, 165); // 1354..1529: "Now lift smoothly into three dimensions..."
    const tSailRise = onAt(b, 1735, 135); // 1738..1992: "surface z = 1/(lx) hovering over that lower triangle"
    const tLevelLines = onAt(b, 2314, 115); // 2314..2679: "moving along y at any fixed x traces a level ridge"
    const tRidgeGlide = onAt(b, 2345, 290); // smooth level tracer bead moving along y at fixed x=0.52
    const tFarEdge = onAt(b, 2745, 76); // 2754..3028: "Near the far edge x = l, rests low at height 1/l^2"
    const tAsymptote = onAt(b, 3095, 115); // 3094..3434: "As x -> 0, triangle pinches while 1/(lx) rockets toward infinity"
    const tVolSweep = onAt(b, 3530, 185); // 3532..3715: "sculpting a raised curved sail that still encloses volume 1"
    const tVolEq = onAt(b, 3668, 96); // 3672..3804: "encloses exact total volume one" (finishes 3764 << 3835!)

    // Top Hero Header (clean phaseSwap: 2D Resolution -> 3D Curved Sail)
    const [h2dOut, h3dIn] = phaseSwap(tLift);
    if (intro > 0.008 && h2dOut > 0.008) {
      safeText(g, 'Triangular Support: Lower Half Only', 960, 68, 35, 'anchor', {
        color: P.green,
        a: intro * h2dOut,
        weight: 700,
      });
    }
    if (h3dIn > 0.008) {
      safeText(g, 'The 3D Curved Raised Sail', 960, 68, 36, 'anchor', {
        color: P.gold,
        a: h3dIn,
        weight: 700,
      });
    }

    // --- UNIFIED 2D -> 3D PERSPECTIVE CAMERA (ZERO idle sinusoidal jitter!) ---
    // Starts straight overhead (yaw=0, pitch=PI/2 -> exact 2D square), then tilts smoothly into hero 3D!
    // Tuned so the full soaring curved sail + upward asymptote arrow fit cleanly in y in [118..845]!
    const uLift = ease(tLift);
    const cam: Cam3D = makeCam3D({
      cx: mix(520, 625, uLift),
      cy: mix(478, 608, uLift),
      scale: mix(1420, 1020, uLift),
      dist: mix(2.78, 3.12, uLift),
      yaw: mix(0.0, -0.48, uLift),
      pitch: mix(Math.PI * 0.5, 0.42, uLift),
      target: [mix(0.5, 0.48, uLift), mix(0.5, 0.42, uLift), mix(0, 0.44, uLift)],
    });

    // Base 3D floor grid on [0, 1]^2 (fades softly when tilted so the triangular sail shines)
    drawGrid3D(g, cam, {
      xRange: [0, 1],
      yRange: [0, 1],
      z: 0,
      stepX: 0.25,
      stepY: 0.25,
      color: P.axis,
      borderColor: P.gloss,
      a: intro * mix(0.18, 0.22, uLift),
      borderAlpha: intro * mix(0.75, 0.46, uLift),
      st: 1.3,
    });

    // Lower Triangle Base Floor (0 <= y <= x <= 1) — luminous green -> violet anchor!
    drawPoly3D(
      g,
      cam,
      [
        [0, 0, 0.002],
        [1, 0, 0.002],
        [1, 1, 0.002],
      ],
      {
        fill: P.purple,
        fill2: P.green,
        fillAlpha: mix(0.16, 0.28, tResolve) * mix(1.0, 0.72, uLift),
        line: P.green,
        st: 2.6,
        a: intro,
        glow: 8,
      },
    );

    // Diagonal Boundary Wall y = x on z = 0
    drawCurve3D(
      g,
      cam,
      [
        [0, 0, 0.004],
        [1, 1, 0.004],
      ],
      P.white,
      {st: 2.6, a: intro * 0.92, dashed: true, glow: 6},
    );

    // Phase 1 ONLY: Excluded Upper Triangle (y > x) stamped impossible in coral, dissolving before tilt!
    const aUpper = tKillUpper * tUpperOut;
    if (aUpper > 0.008) {
      drawPoly3D(
        g,
        cam,
        [
          [0, 0, 0.002],
          [0, 1, 0.002],
          [1, 1, 0.002],
        ],
        {fill: P.coral, fillAlpha: 0.22, line: P.coral, st: 1.8, a: aUpper},
      );
      // Subtle diagonal coral hatch strokes inside upper triangle
      for (let k = 1; k <= 5; k++) {
        const f = k / 6;
        drawCurve3D(
          g,
          cam,
          [
            [0, f, 0.003],
            [f, f, 0.003],
          ],
          P.coral,
          {st: 1.4, a: aUpper * 0.42},
        );
      }
      const pUp = cam.project([0.30, 0.72, 0.01]);
      drawCross(g, pUp.x, pUp.y - 26, 22, P.coral, {st: 3.4, a: aUpper, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{f_{X,Y} = 0}`, pUp.x, pUp.y + 22, 26, 'formula', {a: aUpper, glow: 6});
    }

    // Phase 1 ONLY: Checkmark inside lower triangle (fades cleanly before sail rises)
    const aCheck2D = tResolve * tUpperOut;
    if (aCheck2D > 0.008) {
      const pLo = cam.project([0.68, 0.28, 0.01]);
      drawCheckMark(g, pLo.x, pLo.y - 22, 22, P.green, {st: 3.6, a: aCheck2D, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{\\frac{1}{\\ell x}}`, pLo.x, pLo.y + 26, 30, 'formula', {
        a: aCheck2D,
        glow: 8,
      });
    }

    // 3D Axes (z-axis grows smoothly once camera has cleared overhead tilt!)
    const zAxisProg = ease(clamp((uLift - 0.32) / 0.68));
    const zAxisH = mix(0.02, 1.56, zAxisProg);
    drawAxes3D(g, cam, {
      xRange: [0, 1.12],
      yRange: [0, 1.14],
      zRange: [0, zAxisH],
      origin: [0, 0, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * 0.92,
      st: 2.2,
      main: true,
    });

    // Axis endpoint labels (smoothly projected — z label placed cleanly left of z-axis, zero sail overlap!)
    const pAxX = cam.project([1.20, 0, 0]);
    const pAxY = cam.project([0, 1.24, 0]);
    const pAxZ = cam.project([0, 0, 1.62]);
    g.tex(`\\textcolor{${P.cyan}}{x}`, pAxX.x, Math.min(845, pAxX.y), 26, 'formula', {a: intro});
    g.tex(`\\textcolor{${P.green}}{y}`, pAxY.x, Math.min(845, pAxY.y), 26, 'formula', {a: intro});
    if (uLift > 0.72) {
      const aZ = ease((uLift - 0.72) / 0.28);
      g.tex(`\\textcolor{${P.gold}}{z = f_{X,Y}}`, Math.max(120, pAxZ.x - 16), Math.max(122, pAxZ.y + 4), 24, 'formula', {
        align: 'right',
        a: aZ,
        glow: 6,
      });
    }

    // Corner l ticks on floor
    const pLx = cam.project([1.0, -0.09, 0]);
    const pLy = cam.project([-0.09, 1.0, 0]);
    g.tex(`\\ell`, pLx.x, Math.min(845, pLx.y), 24, 'formula', {color: P.gold, a: intro * 0.9});
    g.tex(`\\ell`, pLy.x, Math.min(845, pLy.y), 24, 'formula', {color: P.gold, a: intro * 0.9});

    // --- HERO 3D CURVED RAISED SAIL: z(x, y) = c / x over lower triangle 0 <= y <= x <= 1 ---
    const xMinSail = 0.16;
    const zScale = 0.21; // at x=1 -> z=0.21 (1/l^2); at x=0.16 -> z=1.3125 (dramatic 6.25x curved sail!)
    const sailHeight = (xv: number) => zScale / Math.max(xMinSail, xv);
    const uRise = ease(tSailRise);

    if (tSailRise > 0.008) {
      // Back & far translucent vertical glass walls beneath the sail (painter-ordered behind sail!)
      // 1. Diagonal rear curtain wall along y = x (from xMinSail to 1)
      const diagWall: Vec3[] = [];
      for (let i = 0; i <= 24; i++) {
        const xv = mix(xMinSail, 1.0, i / 24);
        diagWall.push([xv, xv, sailHeight(xv) * uRise]);
      }
      diagWall.push([1.0, 1.0, 0], [xMinSail, xMinSail, 0]);
      drawPoly3D(g, cam, diagWall, {fill: P.purple, fillAlpha: 0.14, a: tSailRise, st: 0, main: false});

      // 2. Far low edge wall at x = 1, y in [0, 1], height = 1/l^2
      const zFar = sailHeight(1.0) * uRise;
      drawPoly3D(
        g,
        cam,
        [
          [1.0, 0, 0],
          [1.0, 1.0, 0],
          [1.0, 1.0, zFar],
          [1.0, 0, zFar],
        ],
        {
          fill: P.cyan,
          fillAlpha: mix(0.16, 0.34, tFarEdge),
          line: P.cyan,
          st: mix(1.4, 3.0, tFarEdge),
          a: tSailRise,
          glow: mix(0, 10, tFarEdge),
          main: false,
        },
      );

      // 3. Main Curved Triangular Sail Surface via cinema3d drawSurface3D!
      // Parameterized exactly on lower triangle: x = mix(xMinSail, 1, u), y = v * x -> ZERO jagged staircase edges!
      drawSurface3D(
        g,
        cam,
        (u: number, v: number): Vec3 => {
          // Non-uniform spacing packs extra resolution into the steep hyperbolic bow near xMinSail!
          const x = xMinSail + (1.0 - xMinSail) * (u * u * 0.55 + u * 0.45);
          const y = v * x;
          const z = sailHeight(x) * uRise;
          return [x, y, z];
        },
        [0, 1],
        [0, 1],
        {
          nu: 24,
          nv: 14,
          color: P.purple,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.85,
          a: tSailRise * 0.72,
          shadeStrength: 0.46,
          yMaxScreen: 855,
          main: true,
        },
      );

      // Front hyperbolic profile curve along y = 0 (bright cyan-to-gold sweep!)
      const frontEdge: Vec3[] = [];
      const rearEdge: Vec3[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const xv = xMinSail + (1.0 - xMinSail) * (u * u * 0.55 + u * 0.45);
        const zv = sailHeight(xv) * uRise;
        frontEdge.push([xv, 0, zv]);
        rearEdge.push([xv, xv, zv]);
      }
      drawCurve3D(g, cam, frontEdge, P.gold, {st: 3.4, a: tSailRise * 0.96, glow: 10, main: true});
      drawCurve3D(g, cam, rearEdge, P.lightCyan, {st: 2.6, a: tSailRise * 0.88, glow: 6});

      // Far-edge ridge highlight at x = 1 (height 1/l^2)
      if (tFarEdge > 0.008) {
        drawCurve3D(
          g,
          cam,
          [
            [1.0, 0, zFar],
            [1.0, 1.0, zFar],
          ],
          P.cyan,
          {st: 4.2, a: tFarEdge, glow: 14, main: true},
        );
        const pFar = cam.project([1.02, 0.5, zFar]);
        drawGlowDot(g, pFar.x, pFar.y, 6, P.cyan, {a: tFarEdge, glow: 12});
      }

      // Level emerald iso-lines parallel to the y-axis (proving height 1/(lx) is constant in y!)
      if (tLevelLines > 0.008) {
        const xs = [0.24, 0.38, 0.54, 0.74, 0.94];
        xs.forEach((xv, idx) => {
          const prog = ease(clamp(tLevelLines * 1.45 - idx * 0.11));
          if (prog <= 0.01) return;
          const zv = sailHeight(xv) * uRise + 0.01;
          drawCurve3D(
            g,
            cam,
            [
              [xv, 0, zv],
              [xv, xv * prog, zv],
            ],
            P.green,
            {st: 3.2, a: prog * 0.94, glow: 10},
          );
        });

        // Glowing emerald tracer bead gliding cleanly along the level ridge at x = 0.54
        if (tRidgeGlide > 0.008 && tRidgeGlide < 0.992) {
          const xFix = 0.54;
          const yBead = xFix * (0.5 - 0.5 * Math.cos(tRidgeGlide * Math.PI * 2));
          const pBead = cam.project([xFix, yBead, sailHeight(xFix) * uRise + 0.015]);
          drawGlowDot(g, pBead.x, pBead.y, 7.5, P.green, {a: tLevelLines * offAt(b, 2610, 32), glow: 16});
        }
      }

      // Glowing golden upward asymptote plume & arrow at the narrow x -> 0 bow!
      if (tAsymptote > 0.008) {
        const zBow = sailHeight(xMinSail) * uRise;
        const pBowBase = cam.project([xMinSail, xMinSail * 0.5, zBow]);
        const pBowTop = cam.project([xMinSail * 0.78, xMinSail * 0.39, zBow + 0.34 * ease(tAsymptote)]);
        g.line(
          [pBowBase.x, pBowBase.y, pBowTop.x, Math.max(128, pBowTop.y)],
          P.gold,
          3.8,
          tAsymptote * 0.96,
          true,
          true,
          false,
          14,
        );
        drawGlowDot(g, pBowBase.x, pBowBase.y, 6.5, P.gold, {a: tAsymptote, glow: 14});
        g.tex(
          `\\textcolor{${P.gold}}{\\to +\\infty}`,
          pBowTop.x + 22,
          Math.max(134, pBowTop.y + 4),
          28,
          'formula',
          {align: 'left', a: tAsymptote, glow: 10},
        );
      }

      // Translucent golden volume cross-section curtain sweeping along x (width x * height 1/(lx) = 1/l!)
      if (tVolSweep > 0.008) {
        const xCurt = mix(0.92, 0.32, ease(tVolSweep));
        const zCurt = sailHeight(xCurt) * uRise;
        drawPoly3D(
          g,
          cam,
          [
            [xCurt, 0, 0],
            [xCurt, xCurt, 0],
            [xCurt, xCurt, zCurt],
            [xCurt, 0, zCurt],
          ],
          {
            fill: P.gold,
            fillAlpha: 0.32,
            line: P.gold,
            st: 2.8,
            a: tVolSweep * 0.95,
            glow: 10,
            main: true,
          },
        );
      }
    }

    // --- RIGHT MATHEMATICAL PANEL (x = 1525, strictly clear of 3D sail on left-center!) ---
    const rx = 1525;
    if (tResolve > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\begin{cases} \\textcolor{${P.gold}}{\\tfrac{1}{\\ell x}}, & 0 \\le y \\le x \\le \\ell \\\\[6pt] \\textcolor{${P.coral}}{0}, & \\text{otherwise} \\end{cases}`,
        rx,
        228,
        30,
        'formula',
        {color: P.white, a: clamp(tResolve * 1.4), write: tResolve, glow: 8},
      );
    }

    if (tLevelLines > 0.008) {
      g.tex(
        `\\text{Fixed } \\textcolor{${P.cyan}}{x} \\;\\Longrightarrow\\; \\text{flat along } \\textcolor{${P.green}}{y}`,
        rx,
        388,
        28,
        'formula',
        {color: P.white, a: clamp(tLevelLines * 1.4), write: tLevelLines, glow: 6},
      );
    }

    if (tFarEdge > 0.008) {
      g.tex(
        `x = \\ell \\;\\Longrightarrow\\; z = \\textcolor{${P.cyan}}{\\frac{1}{\\ell^2}}`,
        rx,
        496,
        30,
        'formula',
        {color: P.white, a: clamp(tFarEdge * 1.4), write: tFarEdge, glow: 8},
      );
    }

    if (tAsymptote > 0.008) {
      g.tex(
        `x \\to 0^{+} \\;\\Longrightarrow\\; z \\to \\textcolor{${P.gold}}{+\\infty}`,
        rx,
        594,
        30,
        'formula',
        {color: P.white, a: clamp(tAsymptote * 1.4), write: tAsymptote, glow: 10},
      );
    }

    if (tVolEq > 0.008) {
      g.tex(
        `\\mathrm{Volume} = \\int_0^{\\ell} \\textcolor{${P.green}}{x}\\cdot\\textcolor{${P.gold}}{\\frac{1}{\\ell x}}\\,dx = \\textcolor{${P.gold}}{1}`,
        rx,
        742,
        31,
        'formula',
        {color: P.white, a: clamp(tVolEq * 1.4), write: tVolEq, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s38: Defining Conditional Expectation E[Y | X = x]
  // frames=3806, speechFrames=3767, holdFrames=0, maxAnimFinish<=3752
  // --------------------------------------------------------------------------
  s38_conditional_expectation_def: (g, b) => {
    const intro = b.intro(0.5);
    const tIntegral = onAt(b, 480, 66); // 481..575: "setting up the right integral"
    const tCondTitle = onAt(b, 948, 62); // 950..979: "conditional expectation"
    const tSymbol = onAt(b, 1274, 64); // 1277..1397: "written E[Y | X = x]"
    const tOrdStage = onAt(b, 1638, 72); // 1642..1663: "ordinary expectation"
    const tOrdEq = onAt(b, 1852, 74); // 1852..2147: "averages every possible value y against f_Y(y)"
    const tFixX = onAt(b, 2292, 64); // 2296..2380: "capital X landed at little x"
    const tUniverseShift = onAt(b, 2472, 118); // 2474..2590: "step into the conditional universe governed by f_{Y|X}(y|x)"
    const tSwapArc = onAt(b, 2905, 76); // 2882..3226: "evaluate ordinary expectation integral with conditional density"
    const tCondEq = onAt(b, 3260, 108); // 3256..3716: "integral -inf to +inf of y f_{Y|X}(y|x) dy" (finishes 3368 << 3752!)

    // Top Hero Header (clean phaseSwap: Joint Density -> Conditional Expectation)
    const [h1Out, h2In] = phaseSwap(tCondTitle);
    if (intro > 0.008 && h1Out > 0.008) {
      safeText(g, 'From Joint Density to Expectation', 960, 70, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.008) {
      safeText(g, 'Conditional Expectation', 960, 70, 36, 'anchor', {
        color: P.gold,
        a: h2In,
        weight: 700,
      });
    }

    // --- LEFT LIVING BALANCE-BEAM UNIVERSE STAGE (x in [120, 900], y in [220, 760]) ---
    // Small top-left universe badge showing X = x slicing into the conditional world!
    if (tFixX > 0.008) {
      g.tex(
        `\\text{Condition: }\\; \\textcolor{${P.cyan}}{X = x} \\;\\text{ fixed}`,
        510,
        172,
        28,
        'formula',
        {color: P.white, a: tFixX, glow: 8},
      );
      drawCalloutArc(g, [510, 206], [420, 320], {
        bend: -0.22,
        color: P.green,
        st: 2.4,
        a: tUniverseShift * 0.88,
        t: tUniverseShift,
        glow: 8,
      });
    }

    const ax = createAxes2D({
      x0: 150,
      x1: 880,
      y0: 664,
      y1: 298,
      xRange: [0, 1],
      yRange: [0, 3.6],
    });

    // Opening subtle joint-silhouette preview before ordinary expectation balance beam arrives (clean crossfade)
    const aOpening = intro * offAt(b, 1625, 48);
    if (aOpening > 0.008) {
      // Soft glowing concentric joint contour ellipses on left stage
      const cx0 = 515;
      const cy0 = 490;
      const radii = [210, 155, 102, 52];
      radii.forEach((r, idx) => {
        const pts: Point[] = [];
        for (let k = 0; k <= 56; k++) {
          const th = (k / 56) * Math.PI * 2;
          const px = cx0 + Math.cos(th) * r * 1.18 - Math.sin(th) * r * 0.25;
          const py = cy0 + Math.sin(th) * r * 0.68 + Math.cos(th) * r * 0.14;
          pts.push([px, py]);
        }
        g.poly(pts, {fill: P.purple, fillAlpha: 0.07 + idx * 0.04, line: idx === 0 ? P.lightCyan : P.purple, st: 1.8, a: aOpening});
      });
      g.tex(`\\textcolor{${P.purple}}{f_{X,Y}(x,y)}`, cx0, cy0, 34, 'formula', {a: aOpening, glow: 10});
    }

    // Balance Beam & Density Universe (morphs smoothly from Ordinary f_Y(y) -> Conditional f_{Y|X}(y|x)!)
    if (tOrdStage > 0.008) {
      const uShift = ease(tUniverseShift);
      const [ordA, condA] = crossfade(tUniverseShift);

      drawAxes2D(g, ax, {a: tOrdStage * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`y`, ax.x1 + 32, ax.y0, 26, 'formula', {color: P.gloss, a: tOrdStage});

      const curPdf = (yv: number) => mix(ordinaryYDensity(yv), condYDensity(yv), uShift);

      // Dual-layer smooth color crossfade: Cyan Ordinary Density -> Emerald Conditional Density!
      if (ordA > 0.008) {
        drawShadedUnder(g, ax, curPdf, 0.02, 0.98, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.26,
          a: tOrdStage * ordA,
          lineColor: P.cyan,
          st: 3.6,
          glow: 10,
        });
      }
      if (condA > 0.008) {
        drawShadedUnder(g, ax, curPdf, 0.02, 0.98, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.28,
          a: tOrdStage * condA,
          lineColor: P.green,
          st: 3.8,
          glow: 12,
        });
      }

      // Moment-arm vertical weighting stalks underneath the active density curve
      const stalkXs = [0.14, 0.22, 0.30, 0.38, 0.46, 0.56, 0.68, 0.80];
      for (const sx of stalkXs) {
        const hv = curPdf(sx);
        if (hv < 0.06) continue;
        const px = ax.px(sx);
        const py = Math.max(ax.y1, ax.py(hv));
        g.line([px, ax.y0, px, py], P.gold, 1.6, tOrdStage * 0.34, false, false, true);
      }

      // Dynamic Golden Gravity Fulcrum gliding smoothly from E[Y] = 0.470 -> E[Y | X = x] = 0.305!
      const muCur = mix(0.470, 0.305, uShift);
      const fulX = ax.px(muCur);
      drawFulcrum(g, fulX, ax.y0 + 4, 38, P.gold, tOrdStage, 12);
      g.line([fulX, ax.y0, fulX, ax.py(curPdf(muCur))], P.gold, 2.4, tOrdStage * 0.86, false, false, true, 8);

      // Clean mutually exclusive labels beneath fulcrum & above density curve
      const [lblOrdOut, lblCondIn] = phaseSwap(tUniverseShift);
      if (lblOrdOut > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{f_Y(y)}`, ax.px(0.72), ax.py(1.95), 30, 'formula', {
          a: tOrdStage * lblOrdOut,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y]}`, fulX, ax.y0 + 78, 30, 'formula', {
          a: tOrdStage * lblOrdOut,
          glow: 8,
        });
        safeText(g, 'Ordinary Universe', 515, 796, 23, 'anchor', {
          color: P.cyan,
          a: tOrdStage * lblOrdOut * 0.9,
          weight: 700,
        });
      }
      if (lblCondIn > 0.008) {
        g.tex(`\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}`, ax.px(0.54), ax.py(2.85), 30, 'formula', {
          a: lblCondIn,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y\\mid X = x]}`, fulX + 42, ax.y0 + 78, 28, 'formula', {
          a: lblCondIn,
          glow: 10,
        });
        safeText(g, 'Conditional Universe (Area = 1)', 515, 796, 23, 'anchor', {
          color: P.green,
          a: lblCondIn * 0.94,
          weight: 700,
        });
      }
    }

    // --- RIGHT EQUATION ARCHITECTURE (x = 1410, strictly separated from left stage!) ---
    const rx = 1410;

    // Opening joint-integral prelude (clean phaseSwap -> Ordinary Expectation at tOrdEq)
    const [preIntOut, ordEqIn] = phaseSwap(tOrdEq);
    if (tIntegral > 0.008 && preIntOut > 0.008) {
      g.tex(
        `P\\bigl((X,Y) \\in A\\bigr) = \\iint_A \\textcolor{${P.purple}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        rx,
        396,
        30,
        'formula',
        {color: P.white, a: clamp(tIntegral * 1.4) * preIntOut, write: tIntegral, glow: 8},
      );
    }

    // Hero Conditional Expectation Notation at top-right (y = 205)
    if (tSymbol > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[\\textcolor{${P.green}}{Y} \\mid \\textcolor{${P.cyan}}{X = x}]}`,
        rx,
        205,
        48,
        'formula',
        {a: clamp(tSymbol * 1.4), write: tSymbol, glow: 12},
      );
    }

    // Row 1 (y = 396): Ordinary Expectation (dims gently once conditional definition lands below)
    if (ordEqIn > 0.008) {
      const aOrdRow = ordEqIn * mix(1.0, 0.62, tCondEq);
      safeText(g, 'Ordinary Expectation', rx, 326, 23, 'anchor', {color: P.cyan, a: aOrdRow, weight: 700});
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[Y]} = \\int_{-\\infty}^{\\infty} y\\,\\textcolor{${P.cyan}}{f_Y(y)}\\,dy`,
        rx,
        398,
        34,
        'formula',
        {color: P.white, a: aOrdRow, glow: 6},
      );
    }

    // Curved replacement bridge: f_Y(y) -> f_{Y|X}(y | x)
    if (tSwapArc > 0.008) {
      g.line([rx, 456, rx, 518], P.green, 2.6, tSwapArc * 0.9, true, false, false, 8);
      g.tex(
        `\\textcolor{${P.cyan}}{f_Y(y)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}`,
        rx + 188,
        488,
        24,
        'formula',
        {color: P.white, a: tSwapArc, glow: 6},
      );
    }

    // Row 2 (y = 612): Hero Conditional Expectation Integral Definition!
    if (tCondEq > 0.008) {
      safeText(g, 'Conditional Expectation', rx, 542, 24, 'anchor', {color: P.gold, a: tCondEq, weight: 700});
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[Y \\mid X = x]} = \\int_{-\\infty}^{\\infty} y\\,\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}\\,dy`,
        rx,
        626,
        36,
        'formula',
        {color: P.white, a: clamp(tCondEq * 1.4), write: tCondEq, glow: 12},
      );
      g.line([1045, 706, 1775, 706], P.gold, 2.2, tCondEq * 0.72, false, false, false, 8);
      safeText(g, 'Center of mass of the conditional slice', rx, 756, 23, 'anchor', {
        color: P.gloss,
        a: tCondEq * 0.92,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s39: Split-Stage Two-Way Proof of E[Y | X = x] = x/2
  // frames=3883, speechFrames=3844, holdFrames=0, maxAnimFinish<=3829
  // --------------------------------------------------------------------------
  s39_broken_stick_cond_mean: (g, b) => {
    const intro = b.intro(0.5);
    const tHeaderEq = onAt(b, 190, 62); // 193..278: "E[Y | X = x]"
    const tSplit = onAt(b, 398, 58); // 400..409: "two ways"
    const tWay1 = onAt(b, 472, 54); // 470..530: "first by direct calculus"
    const tWay2 = onAt(b, 612, 54); // 610..719: "second by immediate geometric symmetry"

    const tCondPlug = onAt(b, 1088, 68); // 1092..1339: "f_{Y|X}(y|x) equals 1/x on 0 to x"
    const tInfDef = onAt(b, 1595, 62); // 1595..1678: "The infinite integral therefore collapses..."
    const tActiveInt = onAt(b, 1945, 72); // 1939..2182: "integral from 0 to x of y * (1/x) dy"
    const tPullOut = onAt(b, 2418, 72); // 2425..2506: "pull 1/x cleanly outside"
    const tAnti = onAt(b, 2635, 78); // 2636..2922: "y^2/2 -> [y^2/(2x)]_0^x"
    const tSimp = onAt(b, 2965, 92); // 2969..3191: "yields x^2/(2x), simplifying straight to x/2"

    const tSymm = onAt(b, 3260, 72); // 3260..3601: "Symmetry confirms this on sight... Uniform on 0 to x"
    const tFulcrum = onAt(b, 3655, 84); // 3658..3762: "center of mass sits right on the midpoint"
    const tSymmEq = onAt(b, 3748, 66); // 3762..3824: "midpoint x over two" (finishes 3814 <= 3829!)

    // Top Hero Header (strict mutually exclusive phaseSwap — zero hard cuts!)
    const [hdr39Out, hdr39In] = phaseSwap(tHeaderEq);
    if (intro > 0.008 && hdr39Out > 0.008) {
      safeText(g, 'Computing Conditional Expectation', 960, 70, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * hdr39Out,
        weight: 700,
      });
    }
    if (hdr39In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[\\textcolor{${P.green}}{Y} \\mid \\textcolor{${P.cyan}}{X = x}]} \\quad\\text{for the Broken Stick}`,
        960,
        70,
        36,
        'formula',
        {color: P.white, a: hdr39In, glow: 10},
      );
    }

    // Center Split Spine (delicate dashed hairline, zero box containers!)
    if (tSplit > 0.008) {
      g.line([960, 148, 960, 822], P.axis, 1.6, tSplit * 0.52, false, false, true);
    }

    // Column Headers (y = 158)
    if (tWay1 > 0.008) {
      safeText(g, '1. Direct Calculus', 485, 158, 28, 'anchor', {color: P.cyan, a: tWay1, weight: 700});
    }
    if (tWay2 > 0.008) {
      safeText(g, '2. Geometric Symmetry', 1435, 158, 28, 'anchor', {color: P.gold, a: tWay2, weight: 700});
    }

    // =========================================================================
    // LEFT STAGE: DIRECT CALCULUS DERIVATION (x = 485, strictly y in [240..790])
    // =========================================================================
    const lx = 485;

    // Row 1 (y = 264): Clean phaseSwap chain: Conditional PDF -> Infinite Integral -> Collapsed [0, x] Integral
    const [r1aOut, r1bIn] = phaseSwap(tInfDef);
    const [r1bOut, r1cIn] = phaseSwap(tActiveInt);

    if (tCondPlug > 0.008 && r1aOut > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)} = \\textcolor{${P.green}}{\\frac{1}{x}} \\quad \\text{on } [0,\\, \\textcolor{${P.cyan}}{x}]`,
        lx,
        266,
        34,
        'formula',
        {color: P.white, a: clamp(tCondPlug * 1.4) * r1aOut, write: tCondPlug, glow: 8},
      );
    }
    if (r1bIn > 0.008 && r1bOut > 0.008) {
      g.tex(
        `\\mathbb{E}[Y\\mid X = x] = \\int_{-\\infty}^{\\infty} y\\,\\textcolor{${P.green}}{f_{Y|X}(y\\mid x)}\\,dy`,
        lx,
        266,
        32,
        'formula',
        {color: P.white, a: r1bIn * r1bOut, glow: 8},
      );
    }
    if (r1cIn > 0.008) {
      g.tex(
        `\\mathbb{E}[Y\\mid X = x] = \\int_{\\textcolor{${P.cyan}}{0}}^{\\textcolor{${P.cyan}}{x}} y \\cdot \\textcolor{${P.green}}{\\frac{1}{x}}\\,dy`,
        lx,
        266,
        36,
        'formula',
        {color: P.white, a: r1cIn, glow: 10},
      );
    }

    // Row 2 (y = 418): Pull fixed 1/x cleanly outside integral
    if (tPullOut > 0.008) {
      g.tex(
        `= \\textcolor{${P.green}}{\\frac{1}{x}} \\int_{\\textcolor{${P.cyan}}{0}}^{\\textcolor{${P.cyan}}{x}} y\\,dy`,
        lx,
        418,
        38,
        'formula',
        {color: P.white, a: clamp(tPullOut * 1.4), write: tPullOut, glow: 8},
      );
      drawCalloutArc(g, [616, 314], [408, 368], {
        bend: 0.28,
        color: P.green,
        st: 2.2,
        a: tPullOut * 0.72,
        t: tPullOut,
        glow: 6,
      });
    }

    // Row 3 (y = 572): Antiderivative evaluated at 0 and x
    if (tAnti > 0.008) {
      g.tex(
        `= \\left[\\frac{y^2}{2\\textcolor{${P.cyan}}{x}}\\right]_{0}^{\\textcolor{${P.cyan}}{x}}`,
        lx,
        572,
        40,
        'formula',
        {color: P.white, a: clamp(tAnti * 1.4), write: tAnti, glow: 8},
      );
    }

    // Row 4 (y = 736): Final algebraic simplification -> x/2!
    if (tSimp > 0.008) {
      g.tex(
        `= \\frac{x^2}{2x} = \\textcolor{${P.gold}}{\\frac{x}{2}}`,
        lx,
        734,
        46,
        'formula',
        {color: P.white, a: clamp(tSimp * 1.4), write: tSimp, glow: 12},
      );
      const aUnder = onAt(b, 3150, 48);
      if (aUnder > 0.008) {
        g.line([548, 790, 622, 790], P.gold, 3.2, aUnder, false, true, false, 10);
      }
    }

    // =========================================================================
    // RIGHT STAGE: GEOMETRIC SYMMETRY & MIDPOINT FULCRUM (x in [1030, 1840])
    // =========================================================================
    const axR = createAxes2D({
      x0: 1080,
      x1: 1790,
      y0: 572,
      y1: 280,
      xRange: [-0.14, 1.32],
      yRange: [0, 1.55],
    });
    const rX0 = axR.px(0); // ~1148
    const rX1 = axR.px(1); // ~1634
    const rMid = (rX0 + rX1) * 0.5; // ~1391
    const rYTop = axR.py(1.0); // ~384

    if (tCondPlug > 0.008) {
      const aRightBase = tCondPlug * mix(0.76, 1.0, tSymm);

      // Axes centered at y = 0 on left of [0, x]
      g.line([axR.x0, axR.y0, axR.x1 + 16, axR.y0], P.gloss, 2.2, aRightBase * 0.9, true, true);
      g.line([rX0, axR.y0, rX0, axR.y1 - 14], P.gloss, 2.2, aRightBase * 0.9, true, true);
      g.tex(`y`, axR.x1 + 34, axR.y0, 24, 'formula', {color: P.gloss, a: aRightBase});
      g.tex(`\\textcolor{${P.green}}{\\frac{1}{x}}`, rX0 - 34, rYTop, 28, 'formula', {a: aRightBase, glow: 8});
      g.line([rX0 - 6, rYTop, rX0 + 6, rYTop], P.green, 2.2, aRightBase);

      // Ticks 0 and x
      g.tex(`0`, rX0, axR.y0 + 30, 24, 'formula', {color: P.gloss, a: aRightBase});
      g.line([rX1, axR.y0 - 5, rX1, axR.y0 + 6], P.cyan, 2.2, aRightBase);
      g.tex(`\\textcolor{${P.cyan}}{x}`, rX1, axR.y0 + 30, 28, 'formula', {a: aRightBase, glow: 6});

      // Emerald Uniform[0, x] slab
      drawUniformSlab(g, axR, 0, 1, ease(tCondPlug), P.green, {
        fill2: P.cyan,
        fillAlpha: mix(0.22, 0.34, tSymm),
        a: aRightBase,
        st: 4.0,
        glow: mix(8, 16, tSymm),
      });

      // Zero tails outside [0, x]
      g.line([axR.x0 + 6, axR.y0, rX0 - 7, axR.y0], P.coral, 3.0, aRightBase * 0.85);
      g.line([rX1 + 7, axR.y0, axR.x1 + 2, axR.y0], P.coral, 3.0, aRightBase * 0.85);
      drawRing(g, rX0, axR.y0, 5, P.coral, {st: 2.0, a: aRightBase});
      drawRing(g, rX1, axR.y0, 5, P.coral, {st: 2.0, a: aRightBase});
    }

    // Active interval brace [0, x] above slab -> smoothly phaseSwaps into twin equal symmetry halves!
    const [actBraceOut, twinBraceIn] = phaseSwap(tSymm);
    const tActBrace = onAt(b, 1770, 56); // 1777..1876: "active interval from 0 to x"
    if (tActBrace > 0.008 && actBraceOut > 0.008) {
      drawBrace(g, rX0, rX1, rYTop - 20, {
        dir: 'up',
        depth: 16,
        color: P.cyan,
        st: 2.2,
        a: tActBrace * actBraceOut,
        glow: 6,
      });
      g.tex(`\\text{Active: } [0,\\, \\textcolor{${P.cyan}}{x}]`, rMid, rYTop - 60, 26, 'formula', {
        color: P.white,
        a: tActBrace * actBraceOut,
      });
    }

    if (twinBraceIn > 0.008) {
      // Twin equal-mass half-braces proving perfect symmetry around x/2!
      drawBrace(g, rX0, rMid - 4, rYTop - 18, {
        dir: 'up',
        depth: 15,
        color: P.gold,
        st: 2.2,
        a: twinBraceIn,
        glow: 8,
      });
      drawBrace(g, rMid + 4, rX1, rYTop - 18, {
        dir: 'up',
        depth: 15,
        color: P.gold,
        st: 2.2,
        a: twinBraceIn,
        glow: 8,
      });
      g.tex(`\\tfrac{x}{2}`, (rX0 + rMid) * 0.5, rYTop - 56, 26, 'formula', {color: P.gold, a: twinBraceIn});
      g.tex(`\\tfrac{x}{2}`, (rMid + rX1) * 0.5, rYTop - 56, 26, 'formula', {color: P.gold, a: twinBraceIn});

      // Vertical dashed symmetry spine slicing slab into equal left & right halves
      g.line([rMid, rYTop, rMid, axR.y0], P.gold, 2.6, twinBraceIn * 0.92, false, false, true, 10);
    }

    // Golden Center-of-Mass Fulcrum rising squarely under midpoint x/2!
    if (tFulcrum > 0.008) {
      const fRise = mix(34, 0, ease(tFulcrum));
      drawFulcrum(g, rMid, axR.y0 + 4 + fRise, 42, P.gold, tFulcrum, 14);
      g.tex(`\\textcolor{${P.gold}}{\\frac{x}{2}}`, rMid, axR.y0 + 82, 34, 'formula', {
        a: tFulcrum,
        glow: 12,
      });
    }

    // Final Symmetry Payoff Equation (bottom-right, strictly y <= 815 << 890!)
    if (tSymmEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[Y\\mid X = x]} = \\textcolor{${P.gold}}{\\frac{x}{2}}`,
        1435,
        762,
        40,
        'formula',
        {color: P.white, a: clamp(tSymmEq * 1.4), write: tSymmEq, glow: 12},
      );
      drawCheckMark(g, 1188, 762, 18, P.green, {st: 3.4, a: tSymmEq, glow: 10});
    }
  },

  // --------------------------------------------------------------------------
  // s40: The Linear Regression Ridge y = x/2 Across the Lower Triangle
  // frames=3875, speechFrames=3779, holdFrames=0, maxAnimFinish<=3764
  // --------------------------------------------------------------------------
  s40_cond_mean_ridge: (g, b) => {
    const intro = b.intro(0.5);
    const tTopEq = onAt(b, 285, 72); // 288..556: "E[Y | X = x] = x/2"
    const tNotFrozen = onAt(b, 735, 58); // 738..820: "not a single frozen number"
    const tGlideStick = onAt(b, 925, 255); // 931..1192: "glides smoothly as x changes along the stick"
    const tTriSupport = onAt(b, 1295, 76); // 1304..1535: "Return to our lower triangular support 0 <= y <= x <= l"
    const tSampleSlice = onAt(b, 1874, 72); // 1878..2062: "Pick any vertical slice standing above a point x"
    const tFloorCeil = onAt(b, 2318, 92); // 2321..2534: "from floor y = 0 up to diagonal ceiling y = x"
    const tMidDot = onAt(b, 2615, 72); // 2626..2860: "glowing golden midpoint right at coordinate (x, x/2)"
    const tSweep = onAt(b, 2936, 425); // 2938..3361: "sweep x smoothly from 0 to l -> trace crisp straight ridge"
    const tRidgeEq = onAt(b, 3335, 72); // 3340..3425: "the line y equals x over two"
    const tEndpoints = onAt(b, 3602, 92); // 3618..3752: "from origin up to (l, l/2)" (finishes 3694 << 3764!)

    // Top Hero Equation (strict mutually exclusive phaseSwap — zero hard cuts!)
    const [hdr40Out, hdr40In] = phaseSwap(tTopEq);
    if (intro > 0.008 && hdr40Out > 0.008) {
      safeText(g, 'Geometric Meaning of Conditional Expectation', 960, 72, 32, 'anchor', {
        color: P.lightCyan,
        a: intro * hdr40Out,
        weight: 700,
      });
    }
    if (hdr40In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[\\textcolor{${P.green}}{Y} \\mid \\textcolor{${P.cyan}}{X = x}]} = \\textcolor{${P.gold}}{\\frac{x}{2}}`,
        960,
        72,
        44,
        'formula',
        {color: P.white, a: hdr40In, glow: 12},
      );
    }

    // --- LEFT-CENTER (x, y) LOWER TRIANGLE STAGE (x0=205, x1=825, y0=770, y1=180) ---
    const ax = createAxes2D({
      x0: 205,
      x1: 825,
      y0: 770,
      y1: 180,
      xRange: [0, 1.08],
      yRange: [0, 1.08],
    });
    const ox = ax.px(0);
    const oy = ax.py(0);
    const lx = ax.px(1);
    const ly = ax.py(1);

    // Coordinate Axes & Square Bounding Ghost
    drawAxes2D(g, ax, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, oy, 26, 'formula', {a: intro});
    g.tex(`\\textcolor{${P.green}}{y}`, ox, ax.y1 - 32, 26, 'formula', {a: intro});
    g.tex(`0`, ox - 20, oy + 24, 24, 'formula', {color: P.gloss, a: intro});
    g.line([lx, oy - 5, lx, oy + 6], P.gold, 2.0, intro * 0.9);
    g.line([ox - 6, ly, ox + 5, ly], P.gold, 2.0, intro * 0.9);
    g.tex(`\\ell`, lx, oy + 28, 26, 'formula', {color: P.gold, a: intro});
    g.tex(`\\ell`, ox - 26, ly, 26, 'formula', {color: P.gold, a: intro});

    // Subtle Cyan Stick along horizontal axis [0, l] during opening glide (crossfades cleanly into triangle base!)
    const aStickIntro = intro * offAt(b, 1345, 56);
    if (aStickIntro > 0.008) {
      drawBeveledStick(g, ox, lx, oy, 7, {
        fill: P.cyan,
        fill2: P.blue,
        line: P.lightCyan,
        fillAlpha: 0.42,
        a: aStickIntro,
        glow: 8,
        bevel: 4,
      });
      if (tGlideStick > 0.008) {
        // Smooth deterministic back-and-forth glide along stick demonstrating x -> x/2 varies!
        const uG =
          tGlideStick < 0.45
            ? mix(0.62, 0.28, ease(tGlideStick / 0.45))
            : mix(0.28, 0.72, ease((tGlideStick - 0.45) / 0.55));
        const gx = ax.px(uG);
        const gMidX = ax.px(uG * 0.5);
        drawGlowDot(g, gx, oy, 7.5, P.cyan, {a: aStickIntro * tGlideStick, glow: 12});
        drawGlowDot(g, gMidX, oy, 6.0, P.gold, {a: aStickIntro * tGlideStick, glow: 12});
        g.tex(`x`, gx, oy - 30, 26, 'formula', {color: P.cyan, a: aStickIntro * tGlideStick});
        g.tex(`\\tfrac{x}{2}`, gMidX, oy - 30, 24, 'formula', {color: P.gold, a: aStickIntro * tGlideStick});
      }
    }

    // Lower Triangle Support 0 <= y <= x <= l (with subtle sail density density gradient echo!)
    if (tTriSupport > 0.008) {
      // Faint outer square [0, l]^2 reference border
      g.line([ox, ly, lx, ly], P.axis, 1.2, tTriSupport * 0.34, false, false, true);
      g.line([lx, oy, lx, ly], P.axis, 1.4, tTriSupport * 0.48, false, false, true);

      // Luminous lower triangle support
      g.poly(
        [
          [ox, oy],
          [lx, oy],
          [lx, ly],
        ],
        {fill: P.purple, fill2: P.cyan, fillAlpha: 0.18, line: P.purple, st: 2.2, a: tTriSupport, glow: 6},
      );

      // Subtle vertical density-weight shimmer near small x (faint echo of 1/(lx) 3D sail)
      const sailEchoXs = [0.12, 0.22, 0.36, 0.54, 0.74];
      sailEchoXs.forEach((xv, idx) => {
        const sx = ax.px(xv);
        const syTop = ax.py(xv);
        g.line([sx, oy, sx, syTop], P.purple, 1.2, tTriSupport * (0.28 - idx * 0.04));
      });

      // Diagonal ceiling wall y = x
      g.line([ox, oy, lx, ly], P.white, 2.8, tTriSupport * 0.94, false, true, true, 8);
      g.tex(`y = x`, lx + 46, ly - 6, 26, 'formula', {color: P.white, a: tTriSupport, glow: 6});
    }

    // Single Sample Vertical Slice at xSample = 0.64 (dims gently into a witness rib when full sweep starts!)
    const xSample = 0.64;
    const sampleFade = offAt(b, 2912, 46);
    if (tSampleSlice > 0.008 && sampleFade > 0.008) {
      const aSamp = tSampleSlice * sampleFade;
      const sx = ax.px(xSample);
      const syTop = ax.py(xSample);
      const syMid = ax.py(xSample * 0.5);
      const curTopY = mix(oy, syTop, ease(tSampleSlice));

      g.line([sx, oy, sx, curTopY], P.green, 4.0, aSamp * 0.96, false, true, false, 12);
      drawGlowDot(g, sx, oy, 6.5, P.cyan, {a: aSamp, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{x}`, sx, oy + 28, 28, 'formula', {a: aSamp, glow: 8});

      if (tFloorCeil > 0.008) {
        const aFC = tFloorCeil * sampleFade;
        drawGlowDot(g, sx, syTop, 6.5, P.white, {a: aFC, glow: 10});
        // Even uniform density ticks along the vertical chord
        for (let k = 1; k <= 7; k++) {
          const ty = mix(oy, syTop, k / 8);
          g.line([sx - 6, ty, sx + 6, ty], P.green, 1.8, aFC * 0.72);
        }
        g.tex(`(x, x)`, sx - 58, syTop - 16, 24, 'formula', {color: P.white, a: aFC});
      }

      if (tMidDot > 0.008) {
        const aMD = tMidDot * sampleFade;
        drawGlowDot(g, sx, syMid, 8.5, P.gold, {a: aMD, glow: 16, main: true});
        drawRing(g, sx, syMid, 16 * ease(tMidDot), P.gold, {st: 2.4, a: aMD, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{\\bigl(x,\\, \\tfrac{x}{2}\\bigr)}`, sx + 74, syMid, 26, 'formula', {
          a: aMD,
          glow: 10,
        });
      }
    }

    // --- GRAND SWEEP ACROSS [0, l]: DROPPING GOLDEN MIDPOINT PEARLS & TRACING y = x/2 ---
    if (tSweep > 0.008) {
      const uSweep = mix(0.04, 1.0, ease(tSweep));
      const scanX = ax.px(uSweep);
      const scanTopY = ax.py(uSweep);
      const scanMidY = ax.py(uSweep * 0.5);

      // Witness vertical slices & golden balance dots left behind at successive x values!
      const witnessXs = [0.20, 0.36, 0.52, 0.68, 0.84, 1.00];
      for (const wx of witnessXs) {
        const wProg = ease(clamp((uSweep - wx + 0.04) / 0.08));
        if (wProg <= 0.01) continue;
        const px = ax.px(wx);
        const pyT = ax.py(wx);
        const pyM = ax.py(wx * 0.5);
        g.line([px, oy, px, pyT], P.green, 2.2, wProg * 0.62, false, false, false, 4);
        // Tiny symmetry tick marks on upper and lower halves
        g.line([px - 5, (oy + pyM) * 0.5, px + 5, (oy + pyM) * 0.5], P.gold, 1.6, wProg * 0.55);
        g.line([px - 5, (pyM + pyT) * 0.5, px + 5, (pyM + pyT) * 0.5], P.gold, 1.6, wProg * 0.55);
        drawGlowDot(g, px, pyM, 6.5, P.gold, {a: wProg, glow: 12});
      }

      // Live emerald scanning vertical chord (fades softly into the x = l final wall once sweep finishes)
      const aLiveScan = offAt(b, 3380, 40);
      if (aLiveScan > 0.008) {
        g.line([scanX, oy, scanX, scanTopY], P.green, 4.0, aLiveScan * 0.96, false, true, false, 12);
        drawGlowDot(g, scanX, oy, 6.0, P.cyan, {a: aLiveScan, glow: 10});
        drawGlowDot(g, scanX, scanMidY, 8.5, P.gold, {a: aLiveScan, glow: 16});
      }

      // Radiant Continuous Linear Regression Ridge: y = x/2 from (0, 0) up to (uSweep, uSweep/2)!
      g.line([ox, oy, scanX, scanMidY], P.gold, 4.6, clamp(tSweep * 2.2), false, true, false, 16);
    }

    // Endpoint Halo Highlights at Origin (0, 0) and (l, l/2)
    if (tEndpoints > 0.008) {
      const endY = ax.py(0.5);
      drawRing(g, ox, oy, 14 * ease(tEndpoints), P.gold, {st: 2.6, a: tEndpoints, glow: 10});
      drawGlowDot(g, ox, oy, 6, P.gold, {a: tEndpoints, glow: 12});
      drawRing(g, lx, endY, 16 * ease(tEndpoints), P.gold, {st: 2.8, a: tEndpoints, glow: 12});
      drawGlowDot(g, lx, endY, 7.5, P.gold, {a: tEndpoints, glow: 16});
      g.tex(`\\textcolor{${P.gold}}{\\bigl(\\ell,\\, \\tfrac{\\ell}{2}\\bigr)}`, lx + 74, endY, 28, 'formula', {
        a: tEndpoints,
        glow: 10,
      });
    }

    // Crisp Ridge Callout cleanly above (l, l/2) curving into open triangle space
    if (tRidgeEq > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{y = \\frac{x}{2}}`, lx + 82, ax.py(0.73), 30, 'formula', {
        a: tRidgeEq,
        glow: 12,
      });
      drawCalloutArc(g, [lx + 34, ax.py(0.72)], [ax.px(0.74), ax.py(0.39)], {
        bend: 0.22,
        color: P.gold,
        st: 2.2,
        a: tRidgeEq * 0.85,
        t: tRidgeEq,
        glow: 8,
      });
    }

    // --- RIGHT MATHEMATICAL SYNTHESIS PANEL (x = 1430, strictly clear of left triangle!) ---
    const rx = 1430;

    // Header smoothly phaseSwaps: "Function of x" -> "Linear Regression Ridge"
    const [rHOut, rHIn] = phaseSwap(tRidgeEq);
    if (tNotFrozen > 0.008 && rHOut > 0.008) {
      safeText(g, 'A Function of x — Not a Constant', rx, 224, 26, 'anchor', {
        color: P.lightCyan,
        a: tNotFrozen * rHOut,
        weight: 700,
      });
    }
    if (rHIn > 0.008) {
      safeText(g, 'Conditional Mean Ridge', rx, 224, 28, 'anchor', {
        color: P.gold,
        a: rHIn,
        weight: 700,
      });
    }

    if (tSampleSlice > 0.008) {
      g.tex(
        `\\text{Vertical slice at } \\textcolor{${P.cyan}}{x}: \\quad \\textcolor{${P.green}}{y} \\in [0,\\, \\textcolor{${P.cyan}}{x}]`,
        rx,
        356,
        29,
        'formula',
        {color: P.white, a: clamp(tSampleSlice * 1.4), write: tSampleSlice, glow: 6},
      );
    }

    if (tMidDot > 0.008) {
      g.tex(
        `\\text{Balance midpoint: }\\; \\textcolor{${P.gold}}{\\bigl(x,\\, \\tfrac{x}{2}\\bigr)}`,
        rx,
        476,
        30,
        'formula',
        {color: P.white, a: clamp(tMidDot * 1.4), write: tMidDot, glow: 8},
      );
    }

    if (tRidgeEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{y = \\mathbb{E}[Y\\mid X = x] = \\frac{x}{2}}`,
        rx,
        618,
        38,
        'formula',
        {color: P.white, a: clamp(tRidgeEq * 1.4), write: tRidgeEq, glow: 14},
      );
    }

    if (tEndpoints > 0.008) {
      g.tex(
        `(0,\\, 0) \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\bigl(\\ell,\\, \\tfrac{\\ell}{2}\\bigr)}`,
        rx,
        754,
        32,
        'formula',
        {color: P.white, a: clamp(tEndpoints * 1.4), write: tEndpoints, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
