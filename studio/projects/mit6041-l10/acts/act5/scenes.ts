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
// Exact Analytical Math & Pure-Geometry Living Helpers for Act 5
// (Pure #000000 velvet black, ZERO g.rect(), ZERO CJK, ZERO b.t, PALETTE only)
// ============================================================================

const HIGHWAY_MILES = 200;
const V_MIN = 30;
const V_MAX = 60;
const V_SPAN = V_MAX - V_MIN; // 30 mph
const FV_HEIGHT = 1 / V_SPAN; // 1/30
const T_MIN = HIGHWAY_MILES / V_MAX; // 10/3 ≈ 3.3333 hr
const T_MAX = HIGHWAY_MILES / V_MIN; // 20/3 ≈ 6.6667 hr

/** Exact decreasing reciprocal map t = 200 / v. */
function timeFromSpeed(v: number): number {
  return HIGHWAY_MILES / Math.max(1e-3, v);
}

/** Exact CDF F_T(t) = 2 - 20 / (3 t) on [10/3, 20/3]. */
function cdfCruise(t: number): number {
  if (t <= T_MIN) return 0;
  if (t >= T_MAX) return 1;
  return 2 - 20 / (3 * t);
}

/** Exact PDF f_T(t) = 20 / (3 t^2) on [10/3, 20/3]. */
function pdfCruise(t: number): number {
  if (t < T_MIN - 1e-6 || t > T_MAX + 1e-6) return 0;
  return 20 / (3 * t * t);
}

/** Smooth ellipse / circular arc polyline. */
function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  segs = 44,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Pure g.poly translucent rectangular band (ZERO g.rect()). */
function drawQuadBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.22,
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

/** Filled area beneath a 2D curve using pure g.poly + optional glowing ridge (ZERO g.rect()). */
function drawShadedUnderCurve(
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
    st = 3.2,
    glow = 10,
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
    const sy = Math.max(ax.y1 - 6, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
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

/** Flat uniform density slab via pure g.poly + luminous top edge & vertical side guides (ZERO g.rect()). */
function drawUniformSlab(
  g: Stage,
  ax: Axes2D,
  xFrom: number,
  xTo: number,
  heightVal: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.26,
    a = 1,
    st = 3.8,
    glow = 12,
    dashedSides = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    st?: number;
    glow?: number;
    dashedSides?: boolean;
  } = {},
): void {
  if (a <= 0.006 || xTo - xFrom <= 1e-4 || heightVal <= 1e-5) return;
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
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true},
  );
  g.line([sx0, yTop, sx1, yTop], color, st, clamp(a * 0.98), false, true, false, glow);
  g.line([sx0, yBase, sx0, yTop], color, 2.0, clamp(a * 0.72), false, false, dashedSides);
  g.line([sx1, yBase, sx1, yTop], color, 2.0, clamp(a * 0.72), false, false, dashedSides);
}

/** Crisp vertical curly brace along x spanning [y0, y1] (pure Bezier + line). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    side = 'left' as 'left' | 'right',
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
  if (a <= 0.01 || span < 16) return;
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

/** Crisp geometric emerald checkmark path. */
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

/** Sleek aerodynamic minimalist highway car glyph drawn purely with g.poly + wheels (ZERO g.rect()). */
function drawHighwayCar(
  g: Stage,
  cx: number,
  roadY: number,
  {
    scale = 1,
    color = P.cyan as string,
    accent = P.gold as string,
    a = 1,
    glow = 10,
    speedLines = 1,
  } = {},
): void {
  if (a <= 0.008) return;
  const s = scale;
  const wheelR = 11 * s;
  const wheelY = roadY - wheelR - 1;
  const baseY = wheelY + 2 * s;

  // Soft headlight beam cone ahead of nose
  g.poly(
    [
      [cx + 46 * s, baseY - 12 * s],
      [cx + 106 * s, baseY - 26 * s],
      [cx + 106 * s, baseY + 4 * s],
      [cx + 46 * s, baseY - 4 * s],
    ],
    {fill: accent, fillAlpha: 0.14 * a, a: clamp(a), st: 0, main: false},
  );

  // Subtle trailing slipstream speed lines behind car
  if (speedLines > 0.02) {
    const la = clamp(a * speedLines * 0.55);
    g.line([cx - 52 * s, baseY - 24 * s, cx - 88 * s, baseY - 24 * s], color, 2.0, la, false, false, false, 6);
    g.line([cx - 56 * s, baseY - 12 * s, cx - 104 * s, baseY - 12 * s], P.lightCyan, 1.8, la * 0.85, false, false, false, 4);
    g.line([cx - 48 * s, baseY - 34 * s, cx - 74 * s, baseY - 34 * s], color, 1.4, la * 0.65);
  }

  // Aerodynamic coupe body silhouette
  const body: Point[] = [
    [cx - 44 * s, baseY],
    [cx - 46 * s, baseY - 15 * s],
    [cx - 32 * s, baseY - 20 * s],
    [cx - 18 * s, baseY - 35 * s],
    [cx + 12 * s, baseY - 35 * s],
    [cx + 28 * s, baseY - 20 * s],
    [cx + 46 * s, baseY - 14 * s],
    [cx + 47 * s, baseY],
  ];
  g.poly(body, {fill: color, fill2: P.blue, fillAlpha: 0.32, line: color, st: 2.6, a: clamp(a), glow, main: true});

  // Cabin glass contour line
  g.path(
    [
      [cx - 24 * s, baseY - 20 * s],
      [cx - 14 * s, baseY - 30 * s],
      [cx + 9 * s, baseY - 30 * s],
      [cx + 21 * s, baseY - 20 * s],
    ],
    P.white,
    1.5,
    clamp(a * 0.72),
    false,
    false,
    4,
  );

  // Headlight and taillight dots
  drawGlowDot(g, cx + 44 * s, baseY - 10 * s, 3.8 * s, accent, {a, glow: 10});
  drawGlowDot(g, cx - 44 * s, baseY - 11 * s, 3.0 * s, P.coral, {a: a * 0.85, glow: 6});

  // Wheels (dark hub fill + glowing cyan rim)
  for (const wx of [cx - 26 * s, cx + 26 * s]) {
    g.dot(wx, wheelY, wheelR, P.bg, clamp(a), false, 0);
    drawRing(g, wx, wheelY, wheelR, P.white, {st: 2.4, a: clamp(a * 0.94), glow: 4, segs: 24});
    g.dot(wx, wheelY, 3.2 * s, color, clamp(a * 0.9), false, 4);
  }
}

/** Living analog speedometer dial for V in [0, 90] mph with glowing [30, 60] uniform sector. */
function drawSpeedometer(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  speedMph: number,
  {
    a = 1,
    bandAlpha = 0,
    needleAlpha = 1,
  } = {},
): void {
  if (a <= 0.008) return;
  const angStart = (Math.PI * 150) / 180; // 0 mph -> lower-left (150 deg in screen y-down)
  const angEnd = (Math.PI * 390) / 180; // 90 mph -> lower-right (390 deg = 30 deg)
  const angOf = (v: number) => mix(angStart, angEnd, clamp(v / 90));

  // Outer dial rim arc + subtle velvet-glass tint
  const outerArc = arcPts(cx, cy, r, r, angStart, angEnd, 56);
  g.path(outerArc, P.gloss, 2.6, clamp(a * 0.85), true, false, 4);
  const fullDisc = arcPts(cx, cy, r * 0.96, r * 0.96, 0, Math.PI * 2, 48);
  g.poly(fullDisc, {fill: P.blue, fillAlpha: 0.04, a: clamp(a), st: 0, main: false});

  // Glowing [30, 60] mph Uniform window sector!
  if (bandAlpha > 0.008) {
    const ba = clamp(a * bandAlpha);
    const a30 = angOf(30);
    const a60 = angOf(60);
    const outerBand = arcPts(cx, cy, r * 0.95, r * 0.95, a30, a60, 28);
    const innerBand = arcPts(cx, cy, r * 0.62, r * 0.62, a60, a30, 28);
    g.poly([...outerBand, ...innerBand], {
      fill: P.cyan,
      fill2: P.blue,
      fillAlpha: 0.28,
      a: ba,
      st: 0,
      main: true,
    });
    g.path(outerBand, P.cyan, 4.4, ba * 0.96, true, false, 12);
  }

  // Dial ticks every 10 mph (0..90), highlighting 30 and 60
  for (let v = 0; v <= 90; v += 10) {
    const th = angOf(v);
    const isBound = v === 30 || v === 60;
    const isMajor = v % 30 === 0;
    const r0 = r * (isMajor ? 0.78 : 0.85);
    const r1 = r * 0.96;
    const col = isBound && bandAlpha > 0.05 ? P.gold : isMajor ? P.white : P.axis;
    g.line(
      [cx + Math.cos(th) * r0, cy + Math.sin(th) * r0, cx + Math.cos(th) * r1, cy + Math.sin(th) * r1],
      col,
      isBound ? 3.0 : isMajor ? 2.2 : 1.5,
      clamp(a * (isMajor ? 0.94 : 0.65)),
      false,
      false,
      false,
      isBound && bandAlpha > 0.05 ? 8 : 0,
    );
    if (isMajor) {
      const rl = r * 0.61;
      safeText(g, String(v), cx + Math.cos(th) * rl, cy + Math.sin(th) * rl, 20, 'number', {
        color: isBound && bandAlpha > 0.05 ? P.gold : P.gloss,
        a: clamp(a * 0.92),
        weight: isBound ? 700 : 400,
      });
    }
  }

  // Pivoting cruise needle pointing to speedMph
  if (needleAlpha > 0.008) {
    const na = clamp(a * needleAlpha);
    const nth = angOf(speedMph);
    const tx = cx + Math.cos(nth) * (r * 0.74);
    const ty = cy + Math.sin(nth) * (r * 0.74);
    const bx = cx - Math.cos(nth) * (r * 0.16);
    const by = cy - Math.sin(nth) * (r * 0.16);
    g.line([bx, by, tx, ty], P.gold, 3.6, na, false, true, false, 10);
    drawGlowDot(g, tx, ty, 4.5, P.gold, {a: na, glow: 10});
  }

  // Central spindle hub + mph legend
  g.dot(cx, cy, 8, P.white, clamp(a * 0.92), false, 4);
  g.dot(cx, cy, 4, P.bg, clamp(a), false, 0);
  safeText(g, 'mph', cx, cy + r * 0.42, 20, 'anchor', {color: P.gloss, a: clamp(a * 0.85), weight: 700});
}

/** Transient expanding glow ring burst (smoothly blooms and dissolves over prog in [0, 1]). */
function drawCancelSpark(g: Stage, x: number, y: number, prog: number, color: string, a = 1): void {
  const u = clamp(prog);
  if (a <= 0.01 || u <= 0.01 || u >= 0.99) return;
  const env = Math.sin(u * Math.PI);
  const alpha = clamp(a * env);
  const r = mix(10, 48, ease(u));
  drawRing(g, x, y, r, color, {st: 2.6, a: alpha * 0.9, glow: 12});
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2 + 0.25;
    g.line(
      [x + Math.cos(ang) * r * 0.48, y + Math.sin(ang) * r * 0.48, x + Math.cos(ang) * r * 1.15, y + Math.sin(ang) * r * 1.15],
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

// ============================================================================
// ACT 5 SCENES — HIGHWAY CRUISE CONTROL & DECREASING REVERSAL (s33 .. s40)
// 100% Frame-Locked to local/tmp/l10_word_sheets/act5_sheet.txt
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s33: Example Two — Highway Cruise Control
  // frames=3532, speechFrames=3493, holdFrames=0, maxAnimFinish<=3478
  // --------------------------------------------------------------------------
  s33_cruise_control_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tHighway = onAt(b, 474, 72); // 485..504: "open highway"
    const tDistBrace = onAt(b, 625, 64); // 625..708: "fixed distance two hundred miles"
    const tCarIn = onAt(b, 846, 56); // 846..883: "lock your cruise control"
    const tSpeedo = onAt(b, 875, 68); // 875..952: "cruise control at a constant speed V"
    const tCarCruise = onAt(b, 923, 250); // 923..1173: steady cruise glide across highway
    const tRandBand = onAt(b, 1202, 74); // 1202..1348: "randomly ... between thirty and sixty"
    const tSweep1 = onAt(b, 1240, 82); // sweep 46 -> 32
    const tSweep2 = onAt(b, 1322, 86); // sweep 32 -> 58
    const tSweep3 = onAt(b, 1408, 72); // settle 58 -> 45
    const tPdfAxes = onAt(b, 1546, 68); // 1546..1746: "equally likely ... V is uniform on thirty to sixty"
    const tWidth30 = onAt(b, 1823, 60); // 1823..1860: "interval width thirty"
    const tSlab = onAt(b, 1922, 72); // 1922..2066: "flat density f_V equals one over thirty"
    const tTripAsk = onAt(b, 2233, 66); // 2233..2358: "how long your trip will last until arrival"
    const tCarFinish = onAt(b, 2267, 130); // car glides smoothly to 200-mile arrival flag
    const tDistEq = onAt(b, 2449, 58); // 2449..2544: "distance equals speed times time"
    const tTimeEqSwap = onAt(b, 2610, 66); // 2610..2767: "travel time T equals two hundred divided by V"
    const tTargetPdf = onAt(b, 2978, 68); // 2978..3132: "derive the exact PDF f_T(t)"
    const tRangeFirst = onAt(b, 3358, 74); // 3358..3460: "pin down T's exact range first" (finishes 3432 <= 3478!)

    // Top Hero Header
    safeText(g, 'Highway Cruise Control', 960, 64, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-LEFT HIGHWAY CORRIDOR (x in [155, 1245], roadY = 278) ----
    const roadX0 = 155;
    const roadX1 = 1245;
    const roadY = 278;

    if (tHighway > 0.008) {
      const roadEnd = mix(roadX0 + 40, roadX1, ease(tHighway));
      // Translucent asphalt corridor band (pure g.poly)
      drawQuadBand(g, roadX0, roadY - 12, roadEnd, roadY + 20, {
        fill: P.gloss,
        fillAlpha: 0.09,
        a: tHighway,
      });
      // Luminous upper & lower highway rails
      g.line([roadX0, roadY - 12, roadEnd, roadY - 12], P.gloss, 2.0, tHighway * 0.82);
      g.line([roadX0, roadY + 20, roadEnd, roadY + 20], P.gloss, 2.4, tHighway * 0.92, false, true);
      // Dashed lane center stripe
      g.line([roadX0 + 18, roadY + 4, roadEnd - 18, roadY + 4], P.gold, 2.0, tHighway * 0.56, false, false, true);

      // Start & Finish milepost beacons
      g.line([roadX0, roadY - 26, roadX0, roadY + 24], P.cyan, 2.6, tHighway * 0.9, false, false, false, 6);
      drawGlowDot(g, roadX0, roadY - 26, 5.5, P.cyan, {a: tHighway, glow: 10});
      safeText(g, '0 mi', roadX0, roadY + 46, 21, 'number', {color: P.gloss, a: tHighway * 0.92});

      if (tHighway > 0.72) {
        const aEnd = ease((tHighway - 0.72) / 0.28);
        g.line([roadX1, roadY - 28, roadX1, roadY + 24], P.gold, 2.8, aEnd * 0.94, false, false, false, 8);
        drawGlowDot(g, roadX1, roadY - 28, 6.0, P.gold, {a: aEnd, glow: 12});
        safeText(g, '200 mi', roadX1, roadY + 46, 21, 'number', {color: P.gold, a: aEnd * 0.95, weight: 700});
      }
    }

    // Distance Brace: 200 miles
    if (tDistBrace > 0.008) {
      drawBrace(g, roadX0, roadX1, roadY - 58, {
        dir: 'up',
        depth: 18,
        color: P.gold,
        st: 2.3,
        a: tDistBrace,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{200\\text{ miles}}`, (roadX0 + roadX1) * 0.5, roadY - 102, 30, 'formula', {
        a: clamp(tDistBrace * 1.4),
        write: tDistBrace,
        glow: 8,
      });
    }

    // Cruise Control Car gliding smoothly along the 200-mile highway
    if (tCarIn > 0.008) {
      const carX = mix(mix(roadX0 + 78, roadX0 + 690, ease(tCarCruise)), roadX1 - 122, ease(tCarFinish));
      drawHighwayCar(g, carX, roadY + 2, {
        scale: 0.96,
        color: P.cyan,
        accent: P.gold,
        a: tCarIn,
        glow: 10,
        speedLines: mix(1, 0.35, tCarFinish),
      });
      // Crisp velocity arrow + V badge floating right above car cabin
      const arrY = roadY - 46;
      g.line([carX - 24, arrY, carX + 36, arrY], P.cyan, 2.8, tCarIn * 0.94, true, false, false, 8);
      g.tex(`\\textcolor{${P.cyan}}{V}`, carX + 56, arrY, 26, 'formula', {a: tCarIn, glow: 8});
    }

    // Arrival Trip-Time Question Halo near Finish Post (SEG 07)
    if (tTripAsk > 0.008) {
      const [askQOut, askTIn] = phaseSwap(tTimeEqSwap);
      if (askQOut > 0.008) {
        drawRing(g, roadX1, roadY - 28, 16, P.gold, {st: 2.2, a: tTripAsk * askQOut * 0.85, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{T = \\;?}`, roadX1 - 12, roadY - 66, 26, 'formula', {
          a: tTripAsk * askQOut,
          glow: 8,
        });
      }
      if (askTIn > 0.008) {
        drawRing(g, roadX1, roadY - 28, 15, P.gold, {st: 2.4, a: askTIn * 0.9, glow: 10});
      }
    }

    // ---- UPPER-RIGHT ANALOG SPEEDOMETER DIAL (cx = 1580, cy = 248, r = 122) ----
    if (tSpeedo > 0.008) {
      const needleV = mix(
        mix(mix(46, 32, ease(tSweep1)), 58, ease(tSweep2)),
        45,
        ease(tSweep3),
      );
      drawSpeedometer(g, 1580, 248, 122, needleV, {
        a: tSpeedo,
        bandAlpha: tRandBand,
        needleAlpha: tSpeedo,
      });
    }

    // ---- LOWER-LEFT UNIFORM DENSITY f_V(v) = 1/30 on [30, 60] ----
    const axV = createAxes2D({
      x0: 175,
      x1: 1045,
      y0: 718,
      y1: 448,
      xRange: [15, 75],
      yRange: [0, 0.048],
    });

    if (tPdfAxes > 0.008) {
      drawAxes2D(g, axV, {
        a: tPdfAxes * 0.9,
        xTicks: [30, 45, 60],
        yTicks: [],
        gridAlpha: 0,
      });
      g.tex(`\\textcolor{${P.cyan}}{v}\\;\\text{(mph)}`, axV.x1 + 78, axV.y0, 24, 'formula', {
        color: P.gloss,
        a: tPdfAxes * 0.92,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_V(v)}`, axV.x0, axV.y1 - 36, 28, 'formula', {
        a: tPdfAxes,
        glow: 8,
      });
    }

    // Flat Cyan Slab f_V(v) = 1/30 on [30, 60]
    if (tSlab > 0.008) {
      const hCur = FV_HEIGHT * ease(tSlab);
      drawUniformSlab(g, axV, V_MIN, V_MAX, hCur, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.28,
        a: tSlab,
        st: 4.0,
        glow: 12,
      });
      // Left height tick 1/30 on vertical axis
      const yH = axV.py(FV_HEIGHT);
      g.line([axV.x0 - 7, yH, axV.x0 + 6, yH], P.cyan, 2.4, tSlab * 0.95);
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{30}}`, axV.x0 - 38, yH, 26, 'formula', {a: tSlab, glow: 8});

      // Interior unit-area verification
      g.tex(
        `\\text{Area} = 30 \\cdot \\tfrac{1}{30} = \\textcolor{${P.gold}}{1}`,
        axV.px(45),
        (axV.y0 + yH) * 0.5,
        28,
        'formula',
        {color: P.white, a: clamp(tSlab * 1.4), write: tSlab, glow: 6},
      );
    }

    // Interval width 30 brace beneath [30, 60] (clears ticks at y = 745, ends cleanly at y = 838 << 890)
    if (tWidth30 > 0.008) {
      drawBrace(g, axV.px(V_MIN), axV.px(V_MAX), axV.y0 + 54, {
        dir: 'down',
        depth: 16,
        color: P.lightCyan,
        st: 2.2,
        a: tWidth30,
        glow: 6,
      });
      g.tex(`\\text{width} = 30`, axV.px(45), axV.y0 + 96, 24, 'formula', {
        color: P.lightCyan,
        a: tWidth30 * 0.94,
        glow: 6,
      });
    }

    // Highlight endpoints 30 and 60 at SEG 10 ("pin down T's exact range first")
    if (tRangeFirst > 0.008) {
      drawRing(g, axV.px(V_MIN), axV.y0, 14, P.gold, {st: 2.6, a: tRangeFirst, glow: 12});
      drawRing(g, axV.px(V_MAX), axV.y0, 14, P.gold, {st: 2.6, a: tRangeFirst, glow: 12});
      drawGlowDot(g, axV.px(V_MIN), axV.y0, 5.5, P.gold, {a: tRangeFirst, glow: 10});
      drawGlowDot(g, axV.px(V_MAX), axV.y0, 5.5, P.gold, {a: tRangeFirst, glow: 10});
    }

    // ---- LOWER-RIGHT MATHEMATICAL LEDGER (x = 1500, pure floating g.tex, ZERO boxes!) ----
    const rx = 1500;
    if (tPdfAxes > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{V} \\sim \\mathrm{Uniform}[30,\\, 60]`,
        rx,
        452,
        32,
        'formula',
        {color: P.white, a: clamp(tPdfAxes * 1.4), write: tPdfAxes, glow: 8},
      );
    }
    if (tSlab > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_V(v)} = \\tfrac{1}{30} \\quad (30 \\le v \\le 60)`,
        rx,
        536,
        29,
        'formula',
        {color: P.white, a: clamp(tSlab * 1.4), write: tSlab, glow: 8},
      );
    }

    // Distance = Speed * Time -> cleanly phaseSwaps to T = 200 / V
    const [dEqOut, tEqIn] = phaseSwap(tTimeEqSwap);
    if (tDistEq > 0.008 && dEqOut > 0.008) {
      g.tex(
        `\\text{distance} = \\textcolor{${P.cyan}}{V} \\cdot \\textcolor{${P.gold}}{T}`,
        rx,
        636,
        34,
        'formula',
        {color: P.gloss, a: clamp(tDistEq * 1.4) * dEqOut, write: tDistEq, glow: 6},
      );
    }
    if (tEqIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{T} \\;=\\; \\frac{200}{\\textcolor{${P.cyan}}{V}}`,
        rx,
        636,
        42,
        'formula',
        {color: P.white, a: tEqIn, glow: 12},
      );
    }

    // Target PDF f_T(t) + Callout Arc from f_V slab -> Target
    if (tTargetPdf > 0.008) {
      drawCalloutArc(g, [axV.px(60) + 28, axV.py(FV_HEIGHT * 0.55)], [rx - 155, 742], {
        bend: -0.18,
        color: P.gold,
        st: 2.4,
        a: tTargetPdf * 0.85,
        t: tTargetPdf,
        glow: 10,
      });
      g.tex(
        `\\text{Find }\\; \\textcolor{${P.gold}}{f_T(t)}`,
        rx,
        742,
        34,
        'formula',
        {color: P.white, a: clamp(tTargetPdf * 1.4), write: tTargetPdf, glow: 10},
      );
    }

    // Golden habit anchor (y = 824 -> bottom ~840 << 890)
    if (tRangeFirst > 0.008) {
      safeText(g, 'First: Pin Exact Range of T', rx, 824, 24, 'anchor', {
        color: P.gold,
        a: tRangeFirst,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s34: Reversing Endpoints and Checking Units
  // frames=4202, speechFrames=4163, holdFrames=0, maxAnimFinish<=4148
  // --------------------------------------------------------------------------
  s34_cruise_range_and_units: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 200, 110); // 209..371: "reciprocal curve t equals two hundred over v"
    const tFastV = onAt(b, 466, 60); // 466..551: "top speed sixty miles per hour"
    const tFastT = onAt(b, 685, 64); // 685..745: "shortest possible time"
    const tFastEq = onAt(b, 828, 66); // 828..1117: "200/60 = 10/3 ≈ 3.33 hours"
    const tSlowV = onAt(b, 1250, 62); // 1250..1337: "slowest speed thirty miles per hour"
    const tSlowT = onAt(b, 1447, 64); // 1447..1488: "longest trip"
    const tSlowEq = onAt(b, 1572, 66); // 1572..1834: "200/30 = 20/3 ≈ 6.67 hours"

    const tSlipIn = onAt(b, 2025, 52); // 2036..2102: "briefly writes thirty over two hundred"
    const tSlipSlash = onAt(b, 2175, 44); // 2177..2200: "catching himself"
    const tSlipFix = onAt(b, 2260, 66); // 2260..2344: "fixing it to two hundred over thirty"
    const tUnitHdr = onAt(b, 2633, 52); // 2633..2762: "check physical units"
    const tUnitGood = onAt(b, 2852, 62); // 2852..2969: "miles / (miles/hr) = hours"
    const tUnitBad = onAt(b, 3041, 62); // 3041..3164: "speed / distance = inverse hours"
    const tCross = onAt(b, 3301, 90); // 3301..3660: "endpoints crossed over"
    const tRangeLock = onAt(b, 3851, 74); // 3851..3979: "strictly inside ten thirds to twenty thirds"
    const tFlipHint = onAt(b, 4045, 66); // 4028..4110: "foreshadowing our inequality flip" (finishes 4111 <= 4148!)

    // Top Hero Header
    safeText(g, 'Reversing Endpoints & Checking Units', 960, 62, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT 2D RECIPROCAL HYPERBOLA STAGE: t = 200 / v ----
    const ax = createAxes2D({
      x0: 178,
      x1: 980,
      y0: 760,
      y1: 158,
      xRange: [20, 70],
      yRange: [0, 8.2],
    });

    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [30, 40, 50, 60],
      yTicks: [2, 8],
      gridAlpha: 0.08,
    });
    g.tex(`\\textcolor{${P.cyan}}{v}\\;\\text{(mph)}`, ax.x1 + 78, ax.y0, 24, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
    });
    g.tex(`\\textcolor{${P.gold}}{t}\\;\\text{(hr)}`, ax.x0, ax.y1 - 36, 26, 'formula', {
      color: P.gloss,
      a: intro * 0.94,
    });

    // Faint ghost extensions outside [30, 60] + bright hyperbola t = 200/v on [30, 60]
    if (tCurve > 0.008) {
      drawCurve2D(g, ax, timeFromSpeed, {
        xMin: 25,
        xMax: 68,
        color: P.axis,
        st: 2.0,
        a: tCurve * 0.45,
        t: tCurve,
        dashed: true,
        glow: 0,
      });
      drawCurve2D(g, ax, timeFromSpeed, {
        xMin: V_MIN,
        xMax: V_MAX,
        color: P.gold,
        st: 4.4,
        a: tCurve,
        t: tCurve,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.gold}}{t = \\frac{200}{v}}`, ax.px(52), ax.py(5.55), 34, 'formula', {
        a: clamp(tCurve * 1.4),
        write: clamp(tCurve * 1.3),
        glow: 10,
      });
    }

    const sx60 = ax.px(V_MAX);
    const sx30 = ax.px(V_MIN);
    const syTmin = ax.py(T_MIN); // 10/3 ≈ 3.333
    const syTmax = ax.py(T_MAX); // 20/3 ≈ 6.667

    // Active Support Interval [10/3, 20/3] glowing along the vertical t-axis once endpoints map
    if (tCross > 0.008) {
      g.line([ax.x0, syTmax, ax.x0, syTmin], P.gold, 6.2, tCross * 0.96, false, true, false, 14);
      g.line([sx30, ax.y0, sx60, ax.y0], P.cyan, 5.4, tCross * 0.92, false, true, false, 10);
    }

    // Fast Endpoint: v = 60 -> t_min = 10/3
    if (tFastV > 0.008) {
      const yCur = mix(ax.y0, syTmin, ease(tFastV));
      g.line([sx60, ax.y0, sx60, yCur], P.green, 2.8, tFastV * 0.94, false, false, true, 8);
      drawGlowDot(g, sx60, ax.y0, 6.0, P.green, {a: tFastV, glow: 10});
      if (tFastV > 0.78) {
        const aPt = ease((tFastV - 0.78) / 0.22);
        drawGlowDot(g, sx60, syTmin, 7.5, P.green, {a: aPt, glow: 14});
      }
    }
    if (tFastT > 0.008) {
      const xCur = mix(sx60, ax.x0, ease(tFastT));
      const [aNoArrF, aArrF] = crossfade(clamp((tFastT - 0.3) / 0.4));
      if (aNoArrF > 0.01) {
        g.line([sx60, syTmin, xCur, syTmin], P.green, 2.8, tFastT * 0.94 * aNoArrF, false, false, true, 8);
      }
      if (aArrF > 0.01) {
        g.line([sx60, syTmin, xCur, syTmin], P.green, 2.8, tFastT * 0.94 * aArrF, true, false, true, 8);
      }
      if (tFastT > 0.78) {
        const aTick = ease((tFastT - 0.78) / 0.22);
        g.line([ax.x0 - 8, syTmin, ax.x0 + 8, syTmin], P.green, 2.8, aTick);
        drawGlowDot(g, ax.x0, syTmin, 6.0, P.green, {a: aTick, glow: 12});
        g.tex(`\\textcolor{${P.green}}{\\tfrac{10}{3}}`, ax.x0 - 42, syTmin, 27, 'formula', {
          a: aTick,
          glow: 8,
        });
      }
    }

    // Slow Endpoint: v = 30 -> t_max = 20/3
    if (tSlowV > 0.008) {
      const yCur = mix(ax.y0, syTmax, ease(tSlowV));
      g.line([sx30, ax.y0, sx30, yCur], P.coral, 2.8, tSlowV * 0.94, false, false, true, 8);
      drawGlowDot(g, sx30, ax.y0, 6.0, P.coral, {a: tSlowV, glow: 10});
      if (tSlowV > 0.78) {
        const aPt = ease((tSlowV - 0.78) / 0.22);
        drawGlowDot(g, sx30, syTmax, 7.5, P.coral, {a: aPt, glow: 14});
      }
    }
    if (tSlowT > 0.008) {
      const xCur = mix(sx30, ax.x0, ease(tSlowT));
      const [aNoArrS, aArrS] = crossfade(clamp((tSlowT - 0.3) / 0.4));
      if (aNoArrS > 0.01) {
        g.line([sx30, syTmax, xCur, syTmax], P.coral, 2.8, tSlowT * 0.94 * aNoArrS, false, false, true, 8);
      }
      if (aArrS > 0.01) {
        g.line([sx30, syTmax, xCur, syTmax], P.coral, 2.8, tSlowT * 0.94 * aArrS, true, false, true, 8);
      }
      if (tSlowT > 0.78) {
        const aTick = ease((tSlowT - 0.78) / 0.22);
        g.line([ax.x0 - 8, syTmax, ax.x0 + 8, syTmax], P.coral, 2.8, aTick);
        drawGlowDot(g, ax.x0, syTmax, 6.0, P.coral, {a: aTick, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{\\tfrac{20}{3}}`, ax.x0 - 42, syTmax, 27, 'formula', {
          a: aTick,
          glow: 8,
        });
      }
    }

    // Dramatic Crossing Bezier Beams illustrating endpoint order reversal (SEG 09)
    if (tCross > 0.008) {
      g.bezier(
        [sx60, ax.y0 - 8],
        [ax.px(52), ax.py(1.9)],
        [ax.px(35), ax.py(2.8)],
        [ax.x0 + 12, syTmin + 8],
        P.green,
        {st: 2.6, a: tCross * 0.72, t: tCross, arrow: true, glow: 10},
      );
      g.bezier(
        [sx30, ax.y0 - 8],
        [ax.px(34), ax.py(4.2)],
        [ax.px(28), ax.py(6.0)],
        [ax.x0 + 12, syTmax + 8],
        P.coral,
        {st: 2.6, a: tCross * 0.72, t: tCross, arrow: true, glow: 10},
      );
      safeText(g, 'Order Crosses Over', ax.px(42.5), ax.py(0.86), 23, 'anchor', {
        color: P.gold,
        a: tCross * 0.95,
        weight: 700,
      });
    }

    // ---- RIGHT MATHEMATICAL & DIMENSIONAL LEDGER (x = 1465, strictly clean vertical stack) ----
    const rx = 1465;

    if (tFastEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{v_{\\max} = 60} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{t_{\\min} = \\frac{200}{60} = \\frac{10}{3} \\approx 3.33\\text{ hr}}`,
        rx,
        196,
        28,
        'formula',
        {color: P.white, a: clamp(tFastEq * 1.4), write: tFastEq, glow: 8},
      );
    }

    if (tSlowEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{v_{\\min} = 30} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{t_{\\max} = \\frac{200}{30} = \\frac{20}{3} \\approx 6.67\\text{ hr}}`,
        rx,
        304,
        28,
        'formula',
        {color: P.white, a: clamp(tSlowEq * 1.4), write: tSlowEq, glow: 8},
      );
    }

    // Live Chalkboard Slip & Dimensional Sanity Check (SEG 06-08)
    if (tUnitHdr > 0.008) {
      safeText(g, 'Dimensional Sanity Check', rx, 402, 25, 'anchor', {
        color: P.gold,
        a: tUnitHdr,
        weight: 700,
      });
    }

    const [slipOut, fixIn] = phaseSwap(tSlipFix);
    if (tSlipIn > 0.008 && slipOut > 0.008) {
      const aSlip = clamp(tSlipIn * 1.4) * slipOut;
      g.tex(`\\textcolor{${P.coral}}{\\frac{30}{200}\\;\\text{?}}`, rx, 486, 36, 'formula', {
        a: aSlip,
        write: tSlipIn,
        glow: 8,
      });
      if (tSlipSlash > 0.008) {
        drawCross(g, rx - 10, 486, 30, P.coral, {st: 3.6, a: tSlipSlash * slipOut, glow: 10});
      }
    }
    if (fixIn > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\frac{200}{30} = \\frac{20}{3}\\text{ hr}}`,
        rx - 18,
        486,
        34,
        'formula',
        {a: fixIn, glow: 10},
      );
      drawCheckMark(g, rx + 148, 486, 16, P.green, {st: 3.2, a: fixIn, glow: 8});
    }

    if (tUnitGood > 0.008) {
      g.tex(
        `\\frac{\\text{miles}}{\\text{miles/hr}} \\;=\\; \\textcolor{${P.green}}{\\text{hr}}`,
        rx - 22,
        584,
        29,
        'formula',
        {color: P.white, a: clamp(tUnitGood * 1.4), write: tUnitGood, glow: 6},
      );
      drawCheckMark(g, rx + 158, 584, 15, P.green, {st: 3.0, a: tUnitGood, glow: 8});
    }

    if (tUnitBad > 0.008) {
      g.tex(
        `\\frac{\\text{miles/hr}}{\\text{miles}} \\;=\\; \\textcolor{${P.coral}}{\\text{hr}^{-1}}`,
        rx - 22,
        674,
        29,
        'formula',
        {color: P.gloss, a: clamp(tUnitBad * 1.4), write: tUnitBad, glow: 4},
      );
      drawCross(g, rx + 158, 674, 14, P.coral, {st: 3.0, a: tUnitBad, glow: 8});
    }

    // Exact Active Support Lock (SEG 10, y = 780 -> bottom ~818 << 890)
    if (tRangeLock > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{T \\in \\left[\\frac{10}{3},\\; \\frac{20}{3}\\right]} \\approx [3.33,\\, 6.67]\\text{ hr}`,
        rx,
        772,
        31,
        'formula',
        {color: P.white, a: clamp(tRangeLock * 1.4), write: tRangeLock, glow: 10},
      );
    }

    if (tFlipHint > 0.008) {
      safeText(g, 'Endpoints Reversed — Watch the Sign', rx, 836, 22, 'anchor', {
        color: P.coral,
        a: tFlipHint,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s35: Step One — Entering Speed Space
  // frames=3533, speechFrames=3494, holdFrames=0, maxAnimFinish<=3479
  // --------------------------------------------------------------------------
  s35_cruise_cdf_translation: (g, b) => {
    const intro = b.intro(0.5);
    const tCdfDef = onAt(b, 478, 72); // 478..734: "F_T(t) = P(T <= t)"
    const tTimeRay = onAt(b, 628, 64); // 628..734: "P(T <= t)"
    const tNoIntT = onAt(b, 959, 66); // 959..1067: "cannot integrate directly in time space"
    const tBridgeV = onAt(b, 1187, 82); // 1187..1417: "translate immediately back into velocity space"
    const tSubTag = onAt(b, 1522, 56); // 1522..1613: "substitute T = 200 / V"
    const tSubEq = onAt(b, 1892, 68); // 1892..2066: "P(200 / V <= t)"
    const tPosV = onAt(b, 2177, 66); // 2177..2352: "V is strictly positive everywhere"
    const tPosT = onAt(b, 2508, 66); // 2508..2716: "target time t is strictly positive"
    const tMulDiv = onAt(b, 2906, 68); // 2906..3103: "multiply by positive V and divide by positive t"
    const tPauseQ = onAt(b, 3199, 76); // 3199..3467: "pause right before locking the inequality sign" (finishes 3275 << 3479!)

    // Top Hero Header
    safeText(g, 'Step 1: Translating into Speed Space', 960, 62, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-CENTER ALGEBRAIC PIPELINE (clean generous vertical rhythm) ----
    // Row 1 (y = 186): CDF definition F_T(t) = P(T <= t)
    if (tCdfDef > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} \\;=\\; P(\\textcolor{${P.gold}}{T} \\le t)`,
        960,
        186,
        44,
        'formula',
        {color: P.white, a: clamp(tCdfDef * 1.4), write: tCdfDef, glow: 10},
      );
    }

    // Substitution cue floating cleanly to the right of Row 1
    if (tSubTag > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{T} = \\frac{200}{\\textcolor{${P.cyan}}{V}}`, 1515, 186, 34, 'formula', {
        color: P.white,
        a: clamp(tSubTag * 1.4),
        write: tSubTag,
        glow: 8,
      });
      drawCalloutArc(g, [1422, 214], [1182, 266], {
        bend: 0.22,
        color: P.cyan,
        st: 2.2,
        a: tSubTag * 0.85,
        t: tSubTag,
        glow: 8,
      });
    }

    // Row 2 (y = 304): Substituted probability P(200 / V <= t)
    if (tSubEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} \\;=\\; P\\!\\left(\\frac{200}{\\textcolor{${P.cyan}}{V}} \\le t\\right)`,
        960,
        304,
        44,
        'formula',
        {color: P.white, a: clamp(tSubEq * 1.4), write: tSubEq, glow: 10},
      );
    }

    // Row 3 (y = 418): Left & Right Positivity Badges + Center Algebra Action (ZERO boxes!)
    if (tPosV > 0.008) {
      drawCheckMark(g, 224, 418, 15, P.green, {st: 3.0, a: tPosV, glow: 8});
      g.tex(
        `\\textcolor{${P.cyan}}{V} \\in [30,\\, 60] \\implies \\textcolor{${P.green}}{V > 0}`,
        448,
        418,
        29,
        'formula',
        {color: P.white, a: clamp(tPosV * 1.4), write: tPosV, glow: 6},
      );
    }

    if (tPosT > 0.008) {
      drawCheckMark(g, 1252, 418, 15, P.green, {st: 3.0, a: tPosT, glow: 8});
      g.tex(
        `\\textcolor{${P.gold}}{t} \\in \\left[\\tfrac{10}{3},\\, \\tfrac{20}{3}\\right] \\implies \\textcolor{${P.green}}{t > 0}`,
        1492,
        418,
        29,
        'formula',
        {color: P.white, a: clamp(tPosT * 1.4), write: tPosT, glow: 6},
      );
    }

    if (tMulDiv > 0.008) {
      g.tex(
        `\\times\\,\\textcolor{${P.cyan}}{V} > 0, \\quad \\div\\,\\textcolor{${P.gold}}{t} > 0`,
        960,
        418,
        28,
        'formula',
        {color: P.green, a: clamp(tMulDiv * 1.4), write: tMulDiv, glow: 8},
      );
    }

    // Row 4 (y = 528): Cliffhanger Inequality Pause (no spoiler!)
    if (tPauseQ > 0.008) {
      g.tex(
        `\\frac{200}{\\textcolor{${P.cyan}}{V}} \\le \\textcolor{${P.gold}}{t} \\quad\\Longleftrightarrow\\quad \\textcolor{${P.cyan}}{V} \\;\\;\\; \\textcolor{${P.gold}}{?} \\;\\;\\; \\frac{200}{\\textcolor{${P.gold}}{t}}`,
        960,
        528,
        42,
        'formula',
        {color: P.white, a: clamp(tPauseQ * 1.4), write: tPauseQ, glow: 10},
      );
      drawRing(g, 1106, 528, 25, P.gold, {st: 2.6, a: tPauseQ * 0.85, glow: 12});
    }

    // ---- LOWER DUAL-SPACE STAGE: KNOWN SPEED SPACE (LEFT) <-> UNKNOWN TIME SPACE (RIGHT) ----
    // Right Mini-Stage: Time Space T in [10/3, 20/3]
    const axT = createAxes2D({
      x0: 1185,
      x1: 1775,
      y0: 785,
      y1: 635,
      xRange: [2.2, 7.8],
      yRange: [0, 1],
    });
    if (intro > 0.008) {
      g.line([axT.x0, axT.y0, axT.x1 + 18, axT.y0], P.gloss, 2.4, intro * 0.88, true, true);
      g.tex(`\\textcolor{${P.gold}}{t}`, axT.x1 + 36, axT.y0, 25, 'formula', {a: intro * 0.9});
      for (const [tv, lbl] of [
        [T_MIN, '\\tfrac{10}{3}'],
        [T_MAX, '\\tfrac{20}{3}'],
      ] as const) {
        const sx = axT.px(tv);
        g.line([sx, axT.y0 - 6, sx, axT.y0 + 6], P.gold, 2.0, intro * 0.85);
        g.tex(lbl, sx, axT.y0 + 34, 24, 'formula', {color: P.gold, a: intro * 0.9});
      }
      safeText(g, 'Time Space', (axT.x0 + axT.x1) * 0.5, axT.y1 - 24, 23, 'anchor', {
        color: P.gold,
        a: intro * 0.9,
        weight: 700,
      });
    }

    // Highlighted left ray T <= t on Time Space axis
    if (tTimeRay > 0.008) {
      const tMark = 4.7;
      const sxT = axT.px(tMark);
      g.line([axT.px(T_MIN), axT.y0, sxT, axT.y0], P.gold, 6.0, tTimeRay * 0.96, false, true, false, 12);
      drawGlowDot(g, sxT, axT.y0, 6.5, P.gold, {a: tTimeRay, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{t}`, sxT, axT.y0 + 34, 25, 'formula', {a: tTimeRay, glow: 8});
    }

    // Ghostly unknown density curve f_T(t) = ? above Time Axis (SEG 03)
    if (tNoIntT > 0.008) {
      const ghostPts: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        const tv = mix(T_MIN, T_MAX, i / 40);
        const h = 0.55 * Math.exp(-0.28 * (tv - T_MIN)) + 0.14;
        ghostPts.push([axT.px(tv), axT.py(h)]);
      }
      g.path(ghostPts, P.axis, 2.4, tNoIntT * 0.65, false, true);
      g.tex(`\\textcolor{${P.coral}}{f_T(t) = \\;?}`, axT.px(5.15), axT.py(0.62), 26, 'formula', {
        a: tNoIntT * 0.92,
        glow: 6,
      });
    }

    // Left Mini-Stage: Known Velocity Space V ~ Unif[30, 60] (SEG 04)
    const axV = createAxes2D({
      x0: 145,
      x1: 735,
      y0: 785,
      y1: 635,
      xRange: [20, 70],
      yRange: [0, 0.048],
    });
    if (tBridgeV > 0.008) {
      // Curved cyan translation arc sweeping from Time Space -> Speed Space
      drawCalloutArc(g, [axT.x0 - 16, 705], [axV.x1 + 36, 705], {
        bend: 0.24,
        color: P.cyan,
        st: 2.8,
        a: tBridgeV * 0.92,
        t: tBridgeV,
        glow: 10,
      });
      safeText(g, 'Translate', 960, 650, 22, 'anchor', {color: P.lightCyan, a: tBridgeV * 0.9, weight: 700});

      g.line([axV.x0, axV.y0, axV.x1 + 18, axV.y0], P.gloss, 2.4, tBridgeV * 0.88, true, true);
      g.tex(`\\textcolor{${P.cyan}}{v}`, axV.x1 + 36, axV.y0, 25, 'formula', {a: tBridgeV * 0.9});
      for (const vv of [30, 60]) {
        const sx = axV.px(vv);
        g.line([sx, axV.y0 - 6, sx, axV.y0 + 6], P.cyan, 2.0, tBridgeV * 0.88);
        safeText(g, String(vv), sx, axV.y0 + 30, 22, 'number', {color: P.cyan, a: tBridgeV * 0.92});
      }
      drawUniformSlab(g, axV, V_MIN, V_MAX, FV_HEIGHT * ease(tBridgeV), P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.26,
        a: tBridgeV,
        st: 3.4,
        glow: 10,
      });
      safeText(g, 'Speed Space (Known)', (axV.x0 + axV.x1) * 0.5, axV.y1 - 24, 23, 'anchor', {
        color: P.cyan,
        a: tBridgeV * 0.94,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_V = \\tfrac{1}{30}}`, axV.px(45), axV.py(FV_HEIGHT * 0.52), 25, 'formula', {
        a: tBridgeV,
        glow: 6,
      });
    }

    // Subtle symmetric pre-question teaser arrows on Speed Axis (SEG 10, zero spoiler!)
    if (tPauseQ > 0.008) {
      const sxCut = axV.px(200 / 4.7);
      g.line([sxCut, axV.y0 - 24, sxCut, axV.y0 + 6], P.gold, 2.4, tPauseQ * 0.92, false, false, true, 8);
      drawGlowDot(g, sxCut, axV.y0, 6, P.gold, {a: tPauseQ, glow: 10});
      g.line([sxCut - 10, axV.y0, sxCut - 54, axV.y0], P.lightCyan, 3.0, tPauseQ * 0.78, true);
      g.line([sxCut + 10, axV.y0, sxCut + 54, axV.y0], P.purple, 3.0, tPauseQ * 0.78, true);
    }
  },

  // --------------------------------------------------------------------------
  // s36: INTERACTIVE QUESTION HOLD #3 — Which Side of Velocity Wins?
  // kind="question", frames=2916, speechFrames=2916, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (2901) via bLock -> 0 shimmer!
  // - (860..1060, 755..895) stays 100% SPOTLESS #000000 for 3.0s #FFD43B arc!
  // - Neutral equal visual weight across (A) V <= 200/t and (B) V >= 200/t!
  // --------------------------------------------------------------------------
  s36_decreasing_flip_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 2901: frozen bit-identically across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tHyper = onAt(bLock, 44, 108); // 44..227: "decreasing hyperbola t = 200 / v"
    const tCeil = onAt(bLock, 416, 68); // 416..533: "golden horizontal ceiling at height t"
    const tShadeT = onAt(bLock, 593, 72); // 593..762: "shading every trip time T <= t"
    const tCutPt = onAt(bLock, 859, 60); // 859..923: "cuts our hyperbola"
    const tDropV = onAt(bLock, 967, 68); // 967..1129: "exact cutoff speed v = 200 / t"
    const tDriver = onAt(bLock, 1248, 62); // 1248..1310: "driver on the highway"
    const tSplitDir = onAt(bLock, 1685, 68); // 1685..1829: "cross that cutoff speed in one specific direction"
    const tCrossChk = onAt(bLock, 1972, 62); // 1972..2173: "cross check algebra and shaded curve"
    const tPromptEq = onAt(bLock, 2365, 60); // 2365..2510: "look at 200 / V <= t"

    const tOptA = onAt(bLock, 2593, 52); // 2593..2723: "V <= 200 / t" (finishes 2645 << 2901!)
    const tOptB = onAt(bLock, 2775, 52); // 2775..2896: "V >= 200 / t" (finishes 2827 << 2901!)

    // Brief symmetric spotlight pulse on each candidate, settling identically by f = 2895 <= 2901!
    const pulseA = onAt(bLock, 2593, 22) * offAt(bLock, 2722, 32); // finishes 2754
    const pulseB = onAt(bLock, 2775, 22) * offAt(bLock, 2864, 32); // finishes 2896 <= 2901!

    // Top Hero Question Prompt
    safeText(g, 'Which Side of Velocity Wins?', 960, 62, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HYPERBOLA STAGE (x in [88..855], y in [125..730] — FAR clear of (880..1040, 770..885)!) ----
    const ax = createAxes2D({
      x0: 158,
      x1: 808,
      y0: 668,
      y1: 162,
      xRange: [22, 68],
      yRange: [0, 8.0],
    });
    const tCut = 4.65;
    const vCut = HIGHWAY_MILES / tCut; // ≈ 43.01 mph
    const sx30 = ax.px(V_MIN);
    const sx60 = ax.px(V_MAX);
    const sxCut = ax.px(vCut);
    const syCut = ax.py(tCut);

    // Shaded half-plane beneath golden ceiling T <= t (SEG 02)
    if (tShadeT > 0.008) {
      drawQuadBand(g, ax.x0, syCut, ax.x1, ax.y0, {
        fill: P.gold,
        fillAlpha: 0.11,
        a: tShadeT,
      });
      drawVerticalBrace(g, ax.x0 - 10, syCut, ax.y0, {
        side: 'left',
        depth: 14,
        color: P.gold,
        st: 2.2,
        a: tShadeT,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{T \\le t}`, ax.x0 - 66, (syCut + ax.y0) * 0.5, 25, 'formula', {
        a: tShadeT,
        glow: 6,
      });
    }

    // Crisp Coordinate Axes (ticks strictly at y <= 708 << 770)
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [30, 60],
      yTicks: [],
      gridAlpha: 0,
    });
    g.tex(`\\textcolor{${P.cyan}}{v}`, ax.x1 + 32, ax.y0, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.gold}}{t}`, ax.x0, ax.y1 - 32, 26, 'formula', {a: intro * 0.94});

    // Subtle endpoint ticks on t-axis (10/3 and 20/3)
    const syMin = ax.py(T_MIN);
    const syMax = ax.py(T_MAX);
    g.line([ax.x0 - 6, syMin, ax.x0 + 6, syMin], P.gloss, 1.8, intro * 0.78);
    g.line([ax.x0 - 6, syMax, ax.x0 + 6, syMax], P.gloss, 1.8, intro * 0.78);
    g.tex(`\\tfrac{10}{3}`, ax.x0 + 28, syMin, 22, 'formula', {color: P.gloss, a: intro * 0.78});
    g.tex(`\\tfrac{20}{3}`, ax.x0 - 34, syMax, 22, 'formula', {color: P.gloss, a: intro * 0.78});

    // Decreasing Hyperbola t = 200 / v
    if (tHyper > 0.008) {
      drawCurve2D(g, ax, timeFromSpeed, {
        xMin: V_MIN,
        xMax: V_MAX,
        color: P.white,
        st: 4.2,
        a: tHyper * 0.96,
        t: tHyper,
        glow: mix(10, 15, tCrossChk),
      });
      drawGlowDot(g, sx30, syMax, 5.5, P.gloss, {a: tHyper * 0.9, glow: 6});
      drawGlowDot(g, sx60, syMin, 5.5, P.gloss, {a: tHyper * 0.9, glow: 6});
      g.tex(`t = \\frac{200}{v}`, ax.px(53), ax.py(5.85), 32, 'formula', {
        color: P.white,
        a: clamp(tHyper * 1.4),
        write: clamp(tHyper * 1.25),
        glow: 8,
      });
    }

    // Golden Horizontal Ceiling at height t (SEG 02)
    if (tCeil > 0.008) {
      const ceilEnd = mix(ax.x0, ax.x1, ease(tCeil));
      g.line([ax.x0, syCut, ceilEnd, syCut], P.gold, 3.0, tCeil * 0.95, false, true, true, 10);
      drawGlowDot(g, ax.x0, syCut, 6.0, P.gold, {a: tCeil, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{t}`, ax.x0 - 30, syCut, 28, 'formula', {a: tCeil, glow: 8});
    }

    // Exact Intersection & Cutoff Speed Drop v = 200 / t (SEG 03)
    if (tCutPt > 0.008) {
      drawRing(g, sxCut, syCut, 13, P.gold, {st: 2.6, a: tCutPt, glow: 12});
      drawGlowDot(g, sxCut, syCut, 5.5, P.white, {a: tCutPt, glow: 10});
    }
    if (tDropV > 0.008) {
      const dropY = mix(syCut, ax.y0, ease(tDropV));
      g.line([sxCut, syCut, sxCut, dropY], P.gold, 2.6, tDropV * 0.92, false, false, true, 8);
      if (tDropV > 0.78) {
        const aCutLbl = ease((tDropV - 0.78) / 0.22);
        drawGlowDot(g, sxCut, ax.y0, 6.5, P.gold, {a: aCutLbl, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{200}{t}}`, sxCut, ax.y0 + 38, 25, 'formula', {
          a: aCutLbl,
          glow: 8,
        });
      }
    }

    // Two Symmetric Competing Velocity Rays on v-axis (EQUAL neutral weight — ZERO spoiler!)
    if (tSplitDir > 0.008) {
      const leftAlpha = clamp(Math.max(tSplitDir * 0.55, tOptA * mix(0.86, 1.0, pulseA)));
      const rightAlpha = clamp(Math.max(tSplitDir * 0.55, tOptB * mix(0.86, 1.0, pulseB)));

      // Left Ray [30, 200/t] -> Candidate (A) in P.cyan
      g.line([sxCut - 6, ax.y0, sx30, ax.y0], P.cyan, mix(4.6, 6.2, pulseA), leftAlpha, true, true, false, mix(8, 15, pulseA));
      // Right Ray [200/t, 60] -> Candidate (B) in P.purple
      g.line([sxCut + 6, ax.y0, sx60, ax.y0], P.purple, mix(4.6, 6.2, pulseB), rightAlpha, true, true, false, mix(8, 15, pulseB));

      // Compact neutral zone badges (A) and (B) directly above each ray (y = 636, well clear of curve & ticks!)
      if (tOptA > 0.008) {
        const axMid = (sx30 + sxCut) * 0.5;
        drawRing(g, axMid, ax.y0 - 34, 18, P.cyan, {st: 2.2, a: tOptA, glow: mix(6, 14, pulseA)});
        safeText(g, 'A', axMid, ax.y0 - 34, 21, 'anchor', {color: P.white, a: tOptA, weight: 700});
      }
      if (tOptB > 0.008) {
        const bxMid = (sxCut + sx60) * 0.5;
        drawRing(g, bxMid, ax.y0 - 34, 18, P.purple, {st: 2.2, a: tOptB, glow: mix(6, 14, pulseB)});
        safeText(g, 'B', bxMid, ax.y0 - 34, 21, 'anchor', {color: P.white, a: tOptB, weight: 700});
      }
    }

    // ---- RIGHT PROMPT STAGE (x in [1075..1845], y in [150..670] — strictly right of 1040 AND above 770!) ----
    // Minimalist highway driver cue (SEG 04)
    if (tDriver > 0.008) {
      const hx0 = 1135;
      const hx1 = 1795;
      const hy = 228;
      g.line([hx0, hy, hx1, hy], P.gloss, 2.2, tDriver * 0.85);
      g.line([hx0 + 14, hy - 8, hx1 - 14, hy - 8], P.gold, 1.5, tDriver * 0.42, false, false, true);
      drawHighwayCar(g, 1465, hy - 2, {scale: 0.72, color: P.cyan, accent: P.gold, a: tDriver, glow: 8, speedLines: 0.7});
      g.tex(`200\\text{ miles in } \\textcolor{${P.gold}}{T \\le t}`, 1465, 162, 28, 'formula', {
        color: P.white,
        a: clamp(tDriver * 1.4),
        write: tDriver,
        glow: 6,
      });
    }

    // Core Inequality to Invert (SEG 07)
    if (tPromptEq > 0.008) {
      g.tex(
        `\\frac{200}{\\textcolor{${P.cyan}}{V}} \\;\\le\\; \\textcolor{${P.gold}}{t} \\qquad (V > 0,\\; t > 0)`,
        1465,
        348,
        38,
        'formula',
        {color: P.white, a: clamp(tPromptEq * 1.4), write: tPromptEq, glow: 10},
      );
    }

    // Two Neutral Candidate Options (A) and (B) (y = 486 and y = 612 -> strictly <= 645 << 770!)
    const ringX = 1142;
    const eqX = 1200;

    if (tOptA > 0.008) {
      const yA = 486;
      drawRing(g, ringX, yA, 24, P.cyan, {st: 2.5, a: tOptA, glow: mix(6, 15, pulseA)});
      safeText(g, 'A', ringX, yA, 25, 'anchor', {color: P.white, a: tOptA, weight: 700});
      g.tex(
        `\\textcolor{${P.cyan}}{V} \\;\\le\\; \\frac{200}{\\textcolor{${P.gold}}{t}}`,
        eqX,
        yA,
        38,
        'formula',
        {color: P.white, align: 'left', a: clamp(tOptA * 1.4), write: tOptA, glow: mix(4, 12, pulseA)},
      );
      safeText(g, 'Left Ray', 1650, yA, 24, 'anchor', {color: P.cyan, a: tOptA * 0.9, weight: 700});
    }

    if (tOptB > 0.008) {
      const yB = 612;
      drawRing(g, ringX, yB, 24, P.purple, {st: 2.5, a: tOptB, glow: mix(6, 15, pulseB)});
      safeText(g, 'B', ringX, yB, 25, 'anchor', {color: P.white, a: tOptB, weight: 700});
      g.tex(
        `\\textcolor{${P.purple}}{V} \\;\\ge\\; \\frac{200}{\\textcolor{${P.gold}}{t}}`,
        eqX,
        yB,
        38,
        'formula',
        {color: P.white, align: 'left', a: clamp(tOptB * 1.4), write: tOptB, glow: mix(4, 12, pulseB)},
      );
      safeText(g, 'Right Ray', 1650, yB, 24, 'anchor', {color: P.purple, a: tOptB * 0.9, weight: 700});
    }
  },

  // --------------------------------------------------------------------------
  // s37: Shading the Right Tail for the CDF
  // frames=4316, speechFrames=4277, holdFrames=0, maxAnimFinish<=4262
  // --------------------------------------------------------------------------
  s37_cruise_right_tail_area: (g, b) => {
    const intro = b.intro(0.5);
    const tFlipRes = onAt(b, 20, 66); // 11..100: "The inequality flips cleanly"
    const tAlgConfirm = onAt(b, 604, 68); // 604..1001: "multiplying by V gives 200 <= tV so V >= 200/t"
    const tLeftAx = onAt(b, 1110, 70); // 1110..1436: "flat uniform density f_V of height 1/30 on [30, 60]"
    const tCutoff = onAt(b, 1675, 68); // 1675..1913: "cutoff 200/t lands strictly inside [30, 60]"
    const tRightTail = onAt(b, 2126, 76); // 2126..2345: "shade the right tail rectangle from 200/t up to 60"
    const tAreaRaw = onAt(b, 2436, 66); // 2436..2747: "area equals (1/30) * (60 - 200/t)"
    const tBaseBrace = onAt(b, 2595, 58) * offAt(b, 3385, 34); // base length brace (cleanly exits before endpoint sweep!)
    const tSimpSwap = onAt(b, 2892, 68); // 2892..3157: "simplifies cleanly to 2 - 20 / (3t)"
    const tCdfPlot = onAt(b, 2945, 92); // concave-down CDF curve drawing on right stage
    const tChkHint = onAt(b, 3238, 48); // 3238..3354: "check both boundary points"

    // Live boundary-check sweeps on SEG 09 (vCut sweeps cleanly 43.01 -> 60 -> 30!)
    const tSweepLo = onAt(b, 3426, 105); // 3426..3613: t = 10/3 -> 2 - 2 = 0
    const tChkLoEq = onAt(b, 3524, 62);
    const tSweepHi = onAt(b, 3676, 105); // 3676..3834: t = 20/3 -> 2 - 1 = 1
    const tChkHiEq = onAt(b, 3730, 62);
    const tFlatZero = onAt(b, 4005, 62); // 4012..4098: "stays zero below 10/3"
    const tFlatOne = onAt(b, 4148, 72); // 4151..4247: "plateaus at one above 20/3" (finishes 4220 <= 4262!)

    // Current evaluation time t and corresponding cutoff speed v = 200 / t
    const tVal = mix(mix(4.65, T_MIN, ease(tSweepLo)), T_MAX, ease(tSweepHi));
    const vCut = clamp((HIGHWAY_MILES / tVal - V_MIN) / V_SPAN) * V_SPAN + V_MIN;

    // Top Hero Header
    safeText(g, 'Shading the Right Tail for the CDF', 960, 62, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP RESOLUTION & ALGEBRA BAR (y = 166) ----
    if (tFlipRes > 0.008) {
      drawCheckMark(g, 294, 166, 16, P.green, {st: 3.4, a: tFlipRes, glow: 10});
      g.tex(
        `\\frac{200}{\\textcolor{${P.cyan}}{V}} \\le \\textcolor{${P.gold}}{t} \\;\\Longleftrightarrow\\; \\textcolor{${P.green}}{V \\ge \\frac{200}{t}}`,
        535,
        166,
        36,
        'formula',
        {color: P.white, a: clamp(tFlipRes * 1.4), write: tFlipRes, glow: 10},
      );
    }

    if (tAlgConfirm > 0.008) {
      g.tex(
        `200 \\le \\textcolor{${P.gold}}{t}\\,\\textcolor{${P.cyan}}{V} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\frac{200}{t} \\le V}`,
        1420,
        166,
        34,
        'formula',
        {color: P.white, a: clamp(tAlgConfirm * 1.4), write: tAlgConfirm, glow: 8},
      );
    }

    // ---- LOWER-LEFT UNIFORM SPEED DENSITY WITH DYNAMIC RIGHT-TAIL SHADING ----
    const axV = createAxes2D({
      x0: 145,
      x1: 865,
      y0: 682,
      y1: 358,
      xRange: [20, 68],
      yRange: [0, 0.048],
    });

    if (tLeftAx > 0.008) {
      drawAxes2D(g, axV, {
        a: tLeftAx * 0.92,
        xTicks: [30, 60],
        yTicks: [],
        gridAlpha: 0,
      });
      g.tex(`\\textcolor{${P.cyan}}{v}`, axV.x1 + 32, axV.y0, 26, 'formula', {a: tLeftAx * 0.92});
      g.tex(`\\textcolor{${P.cyan}}{f_V(v)}`, axV.x0, axV.y1 - 32, 27, 'formula', {a: tLeftAx, glow: 6});

      const hCur = FV_HEIGHT * ease(tLeftAx);
      // Base cyan uniform slab [30, 60] (dims softly once right tail lights emerald)
      drawUniformSlab(g, axV, V_MIN, V_MAX, hCur, P.cyan, {
        fill2: P.blue,
        fillAlpha: mix(0.26, 0.11, tRightTail),
        a: tLeftAx,
        st: 3.4,
        glow: 8,
      });

      const yH = axV.py(FV_HEIGHT);
      g.line([axV.x0 - 7, yH, axV.x0 + 6, yH], P.cyan, 2.2, tLeftAx * 0.92);
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{30}}`, axV.x0 - 38, yH, 26, 'formula', {a: tLeftAx, glow: 6});
    }

    // Shaded Emerald Right-Tail Rectangle [200/t, 60]
    if (tRightTail > 0.008 && V_MAX - vCut > 0.15) {
      drawUniformSlab(g, axV, vCut, V_MAX, FV_HEIGHT, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.36,
        a: tRightTail,
        st: 4.0,
        glow: 12,
        dashedSides: false,
      });
    }

    // Dynamic Cutoff Line v = 200 / t (label rides cleanly ABOVE slab top so zero tick collision!)
    if (tCutoff > 0.008) {
      const sxCut = axV.px(vCut);
      const yTop = axV.py(FV_HEIGHT);
      g.line([sxCut, axV.y0, sxCut, yTop - 16], P.gold, 3.0, tCutoff * 0.96, false, true, false, 10);
      drawGlowDot(g, sxCut, axV.y0, 6.0, P.gold, {a: tCutoff, glow: 12});

      // Keep 200/t badge cleanly above slab and softly dimmed only if hugging the far-left label
      const edgeFade = clamp((vCut - 31) / 3) * clamp((59 - vCut) / 3);
      const aCutTop = tCutoff * mix(0.35, 1.0, edgeFade) * offAt(b, 3410, 32);
      if (aCutTop > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{200}{t}}`, sxCut, yTop - 44, 27, 'formula', {
          a: aCutTop,
          glow: 8,
        });
      }
    }

    // Right-Tail Base Length Brace (60 - 200/t) beneath [200/t, 60] (exits cleanly before sweep!)
    if (tBaseBrace > 0.008) {
      const sxCut = axV.px(vCut);
      const sx60 = axV.px(V_MAX);
      drawBrace(g, sxCut, sx60, axV.y0 + 54, {
        dir: 'down',
        depth: 16,
        color: P.green,
        st: 2.4,
        a: tBaseBrace,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.green}}{60 - \\tfrac{200}{t}}`, (sxCut + sx60) * 0.5, axV.y0 + 102, 27, 'formula', {
        a: tBaseBrace,
        glow: 8,
      });
    }

    // ---- RIGHT CDF ALGEBRA (phaseSwap at y = 286) + CONCAVE CDF PLOT ----
    const [rawOut, simpIn] = phaseSwap(tSimpSwap);
    if (tAreaRaw > 0.008 && rawOut > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} = \\textcolor{${P.cyan}}{\\frac{1}{30}}\\left(\\textcolor{${P.green}}{60 - \\frac{200}{t}}\\right)`,
        1430,
        286,
        36,
        'formula',
        {color: P.white, a: clamp(tAreaRaw * 1.4) * rawOut, write: tAreaRaw, glow: 8},
      );
    }
    if (simpIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} = 2 - \\frac{20}{3t} \\quad \\left(\\tfrac{10}{3} \\le t \\le \\tfrac{20}{3}\\right)`,
        1430,
        286,
        35,
        'formula',
        {color: P.white, a: simpIn, glow: 12},
      );
    }

    // Lower-Right CDF Coordinate Stage: F_T(t) rising concave-down from (10/3, 0) to (20/3, 1)
    const axC = createAxes2D({
      x0: 1085,
      x1: 1810,
      y0: 682,
      y1: 398,
      xRange: [1.6, 8.4],
      yRange: [0, 1.24],
    });

    if (tCdfPlot > 0.008) {
      drawAxes2D(g, axC, {
        a: tCdfPlot * 0.92,
        xTicks: [],
        yTicks: [1],
        gridAlpha: 0,
      });
      g.tex(`\\textcolor{${P.gold}}{t}`, axC.x1 + 30, axC.y0, 26, 'formula', {a: tCdfPlot * 0.92});
      g.tex(`\\textcolor{${P.gold}}{F_T(t)}`, axC.x0, axC.y1 - 30, 27, 'formula', {a: tCdfPlot, glow: 6});

      // Subtle dashed ceiling at y = 1
      g.line([axC.x0, axC.py(1), axC.x1, axC.py(1)], P.axis, 1.4, tCdfPlot * 0.55, false, false, true);

      // Exact x-ticks 10/3 and 20/3
      const sxLo = axC.px(T_MIN);
      const sxHi = axC.px(T_MAX);
      g.line([sxLo, axC.y0 - 6, sxLo, axC.y0 + 6], P.gloss, 2.0, tCdfPlot * 0.9);
      g.line([sxHi, axC.y0 - 6, sxHi, axC.y0 + 6], P.gloss, 2.0, tCdfPlot * 0.9);
      g.tex(`\\tfrac{10}{3}`, sxLo, axC.y0 + 36, 25, 'formula', {color: P.gloss, a: tCdfPlot * 0.92});
      g.tex(`\\tfrac{20}{3}`, sxHi, axC.y0 + 36, 25, 'formula', {color: P.gloss, a: tCdfPlot * 0.92});

      // Exact concave-down CDF curve 2 - 20 / (3 t)
      drawCurve2D(g, axC, cdfCruise, {
        xMin: T_MIN,
        xMax: T_MAX,
        color: P.gold,
        st: 4.4,
        a: tCdfPlot,
        t: tCdfPlot,
        glow: 14,
      });

      // Live tracking point (tVal, F_T(tVal)) synchronized with left slab right-tail!
      const sxCur = axC.px(tVal);
      const syCur = axC.py(cdfCruise(tVal));
      g.line([sxCur, axC.y0, sxCur, syCur], P.green, 2.0, tCdfPlot * 0.72, false, false, true);
      drawGlowDot(g, sxCur, syCur, 7.0, P.green, {a: tCdfPlot, glow: 14});
    }

    // Boundary verification rings + formulas (SEG 08-09)
    if (tChkHint > 0.008) {
      drawRing(g, axC.px(T_MIN), axC.py(0), 12, P.green, {st: 2.4, a: tChkHint, glow: 10});
      drawRing(g, axC.px(T_MAX), axC.py(1), 12, P.green, {st: 2.4, a: tChkHint, glow: 10});
    }
    if (tChkLoEq > 0.008) {
      g.tex(
        `F_T\\!\\left(\\tfrac{10}{3}\\right) = 2 - 2 = \\textcolor{${P.green}}{0}`,
        1235,
        804,
        28,
        'formula',
        {color: P.white, a: clamp(tChkLoEq * 1.4), write: tChkLoEq, glow: 8},
      );
    }
    if (tChkHiEq > 0.008) {
      g.tex(
        `F_T\\!\\left(\\tfrac{20}{3}\\right) = 2 - 1 = \\textcolor{${P.green}}{1}`,
        1645,
        804,
        28,
        'formula',
        {color: P.white, a: clamp(tChkHiEq * 1.4), write: tChkHiEq, glow: 8},
      );
    }

    // Flat 0 below 10/3 & flat 1 plateau above 20/3 (SEG 10)
    if (tFlatZero > 0.008) {
      const xEnd = mix(axC.px(T_MIN), axC.x0 + 6, ease(tFlatZero));
      g.line([axC.px(T_MIN), axC.py(0), xEnd, axC.py(0)], P.gold, 4.4, tFlatZero * 0.96, false, true, false, 10);
    }
    if (tFlatOne > 0.008) {
      const xEnd = mix(axC.px(T_MAX), axC.x1 - 4, ease(tFlatOne));
      g.line([axC.px(T_MAX), axC.py(1), xEnd, axC.py(1)], P.gold, 4.4, tFlatOne * 0.96, false, true, false, 12);
    }
  },

  // --------------------------------------------------------------------------
  // s38: Step Two — Double Negatives Restore Positivity
  // frames=3771, speechFrames=3732, holdFrames=0, maxAnimFinish<=3717
  // --------------------------------------------------------------------------
  s38_cruise_differentiate_pdf: (g, b) => {
    const intro = b.intro(0.5);
    const tStartEq = onAt(b, 161, 74); // 161..428: "differentiate F_T(t) = 2 - 200/(30t)"
    const tDropTwo = onAt(b, 606, 66); // 606..725: "constant two disappears completely"
    const tZeroStrike = onAt(b, 650, 56);
    const tMinus1 = onAt(b, 1223, 68); // 1223..1451: "one minus sign in front of (200/30) t^{-1}"
    const tMinus2Swap = onAt(b, 1612, 68); // 1612..1842: "pulls down a second minus sign (-1) t^{-2}"
    const tCancelSwap = onAt(b, 1945, 72); // 1945..2122: "cancel cleanly into a radiant positive plus sign"
    const tSpark = onAt(b, 1980, 82); // transient emerald cancellation burst
    const tPdfSweep = onAt(b, 2320, 155); // 2320..2584: tangent glides down CDF tracing f_T(t) = 20/(3t^2)!
    const tPdfEq = onAt(b, 2387, 68); // 2387..2584: "200/(30 t^2) or 20/(3 t^2)"
    const tDomainWalls = onAt(b, 2804, 66); // 2804..2902: "attach its exact active domain immediately"
    const tPieceSwap = onAt(b, 3038, 72); // 3038..3296: "strictly for [10/3, 20/3], dropping to zero outside"
    const tPosSeal = onAt(b, 3436, 70); // 3436..3698: "strictly non-negative across its entire support" (finishes 3506 << 3717!)

    // Top Hero Header
    safeText(g, 'Step 2: Double Negatives Restore Positivity', 960, 62, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT PAIRED STACK: UPPER CDF F_T(t) + LOWER DERIVATIVE PDF f_T(t) (1:1 aligned t-axis!) ----
    const axC = createAxes2D({
      x0: 148,
      x1: 838,
      y0: 410,
      y1: 162,
      xRange: [1.8, 8.2],
      yRange: [0, 1.22],
    });
    const axP = createAxes2D({
      x0: 148,
      x1: 838,
      y0: 760,
      y1: 506,
      xRange: [1.8, 8.2],
      yRange: [0, 0.72],
    });

    // Upper-Left CDF Stage
    drawAxes2D(g, axC, {a: intro * 0.9, xTicks: [], yTicks: [1], gridAlpha: 0});
    g.tex(`\\textcolor{${P.gold}}{F_T(t)}`, axC.x0, axC.y1 - 28, 25, 'formula', {a: intro, glow: 6});
    g.tex(`\\textcolor{${P.gold}}{t}`, axC.x1 + 28, axC.y0, 24, 'formula', {a: intro * 0.9});
    g.line([axC.x0 + 6, axC.py(0), axC.px(T_MIN), axC.py(0)], P.gold, 3.2, intro * 0.72);
    g.line([axC.px(T_MAX), axC.py(1), axC.x1 - 4, axC.py(1)], P.gold, 3.2, intro * 0.72);
    drawCurve2D(g, axC, cdfCruise, {
      xMin: T_MIN,
      xMax: T_MAX,
      color: P.gold,
      st: 4.0,
      a: intro * 0.96,
      t: intro,
      glow: 12,
    });

    // Lower-Left PDF Stage
    drawAxes2D(g, axP, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.green}}{f_T(t) = F_T'(t)}`, axP.x0 + 82, axP.y1 - 38, 25, 'formula', {
      a: intro,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{t}`, axP.x1 + 28, axP.y0, 24, 'formula', {a: intro * 0.9});

    // Shared x-ticks 10/3 and 20/3 on lower axis
    for (const [tv, lbl] of [
      [T_MIN, '\\tfrac{10}{3}'],
      [T_MAX, '\\tfrac{20}{3}'],
    ] as const) {
      const sx = axP.px(tv);
      g.line([sx, axP.y0 - 6, sx, axP.y0 + 6], P.gloss, 2.0, intro * 0.9);
      g.tex(lbl, sx, axP.y0 + 36, 25, 'formula', {color: P.gloss, a: intro * 0.92});
    }

    // Live Tangent Slope Ruler gliding across CDF & plotting PDF f_T(t) synchronously!
    if (tPdfSweep > 0.008) {
      const uS = ease(tPdfSweep);
      const tCur = mix(T_MIN, T_MAX, uS);
      const yC = cdfCruise(tCur);
      const slope = pdfCruise(tCur);

      // Shaded emerald area & glowing curve under PDF up to tCur
      drawShadedUnderCurve(g, axP, pdfCruise, T_MIN, tCur, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        a: clamp(tPdfSweep * 2),
        lineColor: P.gold,
        st: 4.2,
        glow: 12,
      });

      // Live tangent segment on CDF + vertical plumb line to PDF dot (softens cleanly once finished)
      const aGlide = clamp(tPdfSweep * 3) * offAt(b, 2760, 48);
      if (aGlide > 0.008) {
        const dt = 0.62;
        const pL: Point = [axC.px(tCur - dt), axC.py(yC - slope * dt)];
        const pR: Point = [axC.px(tCur + dt), axC.py(yC + slope * dt)];
        g.line([pL[0], pL[1], pR[0], pR[1]], P.green, 3.2, aGlide * 0.95, false, true, false, 10);
        g.line([axC.px(tCur), axC.py(yC), axP.px(tCur), axP.py(slope)], P.green, 2.0, aGlide * 0.68, false, false, true);
        drawGlowDot(g, axC.px(tCur), axC.py(yC), 6.5, P.green, {a: aGlide, glow: 12});
        drawGlowDot(g, axP.px(tCur), axP.py(slope), 6.5, P.gold, {a: aGlide, glow: 12});
      }
    }

    // Boundary cutoff walls & abrupt zero drops outside [10/3, 20/3] (SEG 08-09)
    if (tDomainWalls > 0.008) {
      const sxLo = axP.px(T_MIN);
      const sxHi = axP.px(T_MAX);
      g.line([sxLo, axC.y0, sxLo, axP.py(pdfCruise(T_MIN))], P.axis, 1.8, tDomainWalls * 0.65, false, false, true);
      g.line([sxHi, axC.py(1), sxHi, axP.py(pdfCruise(T_MAX))], P.axis, 1.8, tDomainWalls * 0.65, false, false, true);
      g.line([sxLo, axP.y0, sxLo, axP.py(pdfCruise(T_MIN))], P.gold, 2.4, tDomainWalls * 0.85, false, false, true);
      g.line([sxHi, axP.y0, sxHi, axP.py(pdfCruise(T_MAX))], P.gold, 2.4, tDomainWalls * 0.85, false, false, true);
      drawGlowDot(g, sxLo, axP.py(0.6), 6.0, P.gold, {a: tDomainWalls, glow: 12});
      drawGlowDot(g, sxHi, axP.py(0.15), 6.0, P.gold, {a: tDomainWalls, glow: 12});
    }

    if (tPieceSwap > 0.008) {
      const aZero = ease(tPieceSwap);
      g.line([axP.x0 + 6, axP.y0, axP.px(T_MIN) - 7, axP.y0], P.coral, 4.0, aZero * 0.94, false, true, false, 8);
      g.line([axP.px(T_MAX) + 7, axP.y0, axP.x1 - 4, axP.y0], P.coral, 4.0, aZero * 0.94, false, true, false, 8);
      drawRing(g, axP.px(T_MIN), axP.y0, 5.5, P.coral, {st: 2.2, a: aZero, glow: 4});
      drawRing(g, axP.px(T_MAX), axP.y0, 5.5, P.coral, {st: 2.2, a: aZero, glow: 4});
      g.tex(`\\textcolor{${P.coral}}{0}`, (axP.x0 + axP.px(T_MIN)) * 0.5, axP.y0 - 28, 24, 'formula', {a: aZero});
      g.tex(`\\textcolor{${P.coral}}{0}`, (axP.px(T_MAX) + axP.x1) * 0.5, axP.y0 - 28, 24, 'formula', {a: aZero});
    }

    // ---- RIGHT ALGEBRAIC DIFFERENTIATION CHOREOGRAPHY (x = 1390) ----
    const rx = 1390;

    // Row 1 (y = 192): Starting CDF written in power form
    if (tStartEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} \\;=\\; \\textcolor{${P.cyan}}{2} \\;\\textcolor{${P.coral}}{-}\\; \\frac{200}{30}\\,t^{-1}`,
        rx,
        192,
        38,
        'formula',
        {color: P.white, a: clamp(tStartEq * 1.4), write: tStartEq, glow: 8},
      );
    }

    // Row 2 (y = 312): Constant 2 vanishes under d/dt
    if (tDropTwo > 0.008) {
      g.tex(
        `\\frac{d}{dt}(\\textcolor{${P.cyan}}{2}) = \\textcolor{${P.axis}}{0} \\qquad \\Longrightarrow \\qquad \\text{only } \\; \\textcolor{${P.coral}}{-}\\frac{200}{30}\\,t^{-1} \\; \\text{ remains}`,
        rx,
        312,
        29,
        'formula',
        {color: P.gloss, a: clamp(tDropTwo * 1.4), write: tDropTwo, glow: 6},
      );
      if (tZeroStrike > 0.008) {
        g.line([rx - 318, 330, rx - 256, 294], P.coral, 2.8, tZeroStrike * 0.9, false, false, false, 6);
      }
    }

    // Row 3 (y = 446): 3-Stage Double-Negative Cancellation via mutually exclusive phaseSwaps!
    const [m1Out, m2In] = phaseSwap(tMinus2Swap);
    const [m2Out, posIn] = phaseSwap(tCancelSwap);

    // Stage 3a: First minus sign highlighted from right-tail subtraction
    if (tMinus1 > 0.008 && m1Out > 0.008) {
      g.tex(
        `f_T(t) \\;=\\; \\textcolor{${P.coral}}{-}\\,\\frac{200}{30} \\cdot \\frac{d}{dt}\\!\\left(t^{-1}\\right)`,
        rx,
        446,
        38,
        'formula',
        {color: P.white, a: clamp(tMinus1 * 1.4) * m1Out, write: tMinus1, glow: 8},
      );
    }

    // Stage 3b: Second minus sign pulled down from power rule
    if (m2In > 0.008 && m2Out > 0.008) {
      g.tex(
        `f_T(t) \\;=\\; \\left(\\textcolor{${P.coral}}{-}\\frac{200}{30}\\right) \\cdot \\left(\\textcolor{${P.coral}}{-1}\\cdot t^{-2}\\right)`,
        rx,
        446,
        38,
        'formula',
        {color: P.white, a: m2In * m2Out, glow: 10},
      );
    }

    // Stage 3c: Both minus signs cancel into a radiant emerald +!
    if (posIn > 0.008) {
      g.tex(
        `f_T(t) \\;=\\; \\textcolor{${P.green}}{+}\\,\\frac{200}{30}\\,t^{-2}`,
        rx,
        446,
        42,
        'formula',
        {color: P.white, a: posIn, glow: 12},
      );
    }
    if (tSpark > 0.008 && tSpark < 0.992) {
      drawCancelSpark(g, rx + 4, 446, tSpark, P.green, 1);
    }

    // Row 4 (y = 636): Clean phaseSwap from simplified ratio -> complete piecewise definition!
    const [eqOut, pieceIn] = phaseSwap(tPieceSwap);
    if (tPdfEq > 0.008 && eqOut > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{f_T(t)} \\;=\\; \\frac{200}{30\\,t^2} \\;=\\; \\textcolor{${P.gold}}{\\frac{20}{3\\,t^2}}`,
        rx,
        626,
        42,
        'formula',
        {color: P.white, a: clamp(tPdfEq * 1.4) * eqOut, write: tPdfEq, glow: 12},
      );
    }
    if (pieceIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{f_T(t)} = \\begin{cases} \\textcolor{${P.gold}}{\\dfrac{20}{3\\,t^2}}, & \\tfrac{10}{3} \\le t \\le \\tfrac{20}{3} \\\\[10pt] \\textcolor{${P.coral}}{0}, & \\text{otherwise} \\end{cases}`,
        rx,
        634,
        34,
        'formula',
        {color: P.white, a: pieceIn, glow: 12},
      );
    }

    // Row 5 (y = 810 -> bottom ~836 << 890): Positivity rescued seal (SEG 10)
    if (tPosSeal > 0.008) {
      drawCheckMark(g, rx - 165, 808, 16, P.green, {st: 3.4, a: tPosSeal, glow: 10});
      g.tex(
        `\\textcolor{${P.green}}{f_T(t) \\ge 0} \\quad \\text{everywhere}`,
        rx + 25,
        808,
        30,
        'formula',
        {color: P.white, a: clamp(tPosSeal * 1.4), write: tPosSeal, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s39: Why Faster Trips Are Four Times Denser
  // frames=3821, speechFrames=3782, holdFrames=0, maxAnimFinish<=3767
  // --------------------------------------------------------------------------
  s39_cruise_shape_and_area: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 160, 88); // 178..347: "f_T(t) = 20 / (3 t^2)"
    const tBothEdges = onAt(b, 518, 56); // 518..672: "both edges of 10/3 to 20/3"
    const tFastEdge = onAt(b, 797, 72); // 797..990: "at 10/3 gives density height 0.60"
    const tSlowEdge = onAt(b, 1117, 76); // 1117..1496: "at 20/3 drops fourfold to 0.15"
    const tFourX = onAt(b, 1726, 64); // 1726..1865: "four times denser per hour"
    const tSpeedRibbon = onAt(b, 2000, 68); // 1998..2153: "why does highway arithmetic pack probability..."
    const tFastBand = onAt(b, 2270, 78); // 2270..2515: "55 to 60 saves only 0.30 hours"
    const tSlowBand = onAt(b, 2618, 78); // 2618..2920: "35 to 30 adds 0.95 hours"
    const tEqualMass = onAt(b, 3030, 66); // 3030..3311: "equal speed probability compresses / stretches"
    const tAreaWash = onAt(b, 3490, 96); // 3497..3758: "integrating 20/(3t^2) yields exact one" (finishes 3586 << 3767!)

    // Top Hero Header
    safeText(g, 'Why Faster Trips Are Four Times Denser', 960, 62, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT-MAIN HERO PDF STAGE: f_T(t) = 20 / (3 t^2) (exact 4:1 visual height ratio!) ----
    const ax = createAxes2D({
      x0: 155,
      x1: 1055,
      y0: 716,
      y1: 175,
      xRange: [2.2, 7.8],
      yRange: [0, 0.72],
    });
    const sxLo = ax.px(T_MIN); // 3.333
    const sxHi = ax.px(T_MAX); // 6.667
    const sy060 = ax.py(0.6); // exact 3/5
    const sy015 = ax.py(0.15); // exact 3/20 (exact 1/4 height of 0.60!)

    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
    });
    g.tex(`\\textcolor{${P.gold}}{t}\\;\\text{(hr)}`, ax.x1 + 68, ax.y0, 24, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
    });
    g.tex(`\\textcolor{${P.gold}}{f_T(t)}`, ax.x0, ax.y1 - 34, 28, 'formula', {a: intro, glow: 8});

    // Ticks 10/3 and 20/3 on t-axis
    g.line([sxLo, ax.y0 - 6, sxLo, ax.y0 + 6], P.gloss, 2.0, intro * 0.9);
    g.line([sxHi, ax.y0 - 6, sxHi, ax.y0 + 6], P.gloss, 2.0, intro * 0.9);
    g.tex(`\\tfrac{10}{3}`, sxLo, ax.y0 + 36, 25, 'formula', {color: P.gloss, a: intro * 0.94});
    g.tex(`\\tfrac{20}{3}`, sxHi, ax.y0 + 36, 25, 'formula', {color: P.gloss, a: intro * 0.94});

    // Base translucent area & decaying curve f_T(t) = 20 / (3 t^2)
    if (tCurve > 0.008) {
      const tEnd = mix(T_MIN, T_MAX, ease(tCurve));
      drawShadedUnderCurve(g, ax, pdfCruise, T_MIN, tEnd, P.gold, {
        fill2: P.orange,
        fillAlpha: mix(0.22, 0.12, tFastBand) + mix(0, 0.20, tAreaWash),
        a: tCurve,
        lineColor: P.gold,
        st: 4.4,
        glow: 14,
      });
      // Abrupt zero tails outside [10/3, 20/3]
      g.line([ax.x0 + 6, ax.y0, sxLo - 6, ax.y0], P.coral, 3.4, tCurve * 0.85);
      g.line([sxHi + 6, ax.y0, ax.x1 - 4, ax.y0], P.coral, 3.4, tCurve * 0.85);
      g.line([sxLo, ax.y0, sxLo, sy060], P.gold, 2.6, tCurve * 0.88, false, false, true);
      g.line([sxHi, ax.y0, sxHi, sy015], P.gold, 2.6, tCurve * 0.88, false, false, true);

      g.tex(`\\textcolor{${P.gold}}{f_T(t) = \\frac{20}{3\\,t^2}}`, ax.px(5.6), ax.py(0.55), 34, 'formula', {
        a: clamp(tCurve * 1.4),
        write: tCurve,
        glow: 10,
      });
    }

    // Highlighted Speed-Band Strips inside f_T(t): [55, 60] mph -> [10/3, 40/11] & [30, 35] mph -> [40/7, 20/3]!
    const t55 = HIGHWAY_MILES / 55; // 40/11 ≈ 3.6364 hr (Δt = 0.303 hr)
    const t35 = HIGHWAY_MILES / 35; // 40/7 ≈ 5.7143 hr (Δt = 0.952 hr)

    if (tFastBand > 0.008) {
      drawShadedUnderCurve(g, ax, pdfCruise, T_MIN, t55, P.green, {
        fill2: P.gold,
        fillAlpha: 0.44,
        a: tFastBand,
        lineColor: P.green,
        st: 3.4,
        glow: 12,
      });
      // Width brace beneath narrow tall strip [3.33, 3.64]
      drawBrace(g, ax.px(T_MIN), ax.px(t55), ax.y0 + 66, {
        dir: 'down',
        depth: 12,
        color: P.green,
        st: 2.2,
        a: tFastBand,
        glow: 8,
      });
      safeText(g, '0.30 hr', ax.px(3.52), ax.y0 + 106, 22, 'number', {
        color: P.green,
        a: tFastBand,
        weight: 700,
      });
    }

    if (tSlowBand > 0.008) {
      drawShadedUnderCurve(g, ax, pdfCruise, t35, T_MAX, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.44,
        a: tSlowBand,
        lineColor: P.cyan,
        st: 3.4,
        glow: 12,
      });
      // Width brace beneath wide thin strip [5.71, 6.67]
      drawBrace(g, ax.px(t35), ax.px(T_MAX), ax.y0 + 66, {
        dir: 'down',
        depth: 14,
        color: P.cyan,
        st: 2.2,
        a: tSlowBand,
        glow: 8,
      });
      safeText(g, '0.95 hr', ax.px((t35 + T_MAX) * 0.5), ax.y0 + 106, 22, 'number', {
        color: P.cyan,
        a: tSlowBand,
        weight: 700,
      });
    }

    // Equal probability mass P = 1/6 callouts pointing to BOTH strips (SEG 09)
    if (tEqualMass > 0.008) {
      g.tex(`\\textcolor{${P.green}}{P = \\tfrac{1}{6}}`, ax.px(4.35), ax.py(0.45), 25, 'formula', {
        a: tEqualMass,
        glow: 8,
      });
      drawCalloutArc(g, [ax.px(4.02), ax.py(0.44)], [ax.px(3.54), ax.py(0.36)], {
        bend: -0.2,
        color: P.green,
        st: 2.0,
        a: tEqualMass * 0.9,
        t: tEqualMass,
        glow: 6,
      });

      g.tex(`\\textcolor{${P.cyan}}{P = \\tfrac{1}{6}}`, ax.px(6.18), ax.py(0.28), 25, 'formula', {
        a: tEqualMass,
        glow: 8,
      });
      drawCalloutArc(g, [ax.px(6.18), ax.py(0.23)], [ax.px(6.18), ax.py(0.11)], {
        bend: 0.12,
        color: P.cyan,
        st: 2.0,
        a: tEqualMass * 0.9,
        t: tEqualMass,
        glow: 6,
      });
    }

    // Edge Height Probes: 0.60 at t = 10/3 vs 0.15 at t = 20/3 (SEG 02-05)
    if (tBothEdges > 0.008) {
      drawGlowDot(g, sxLo, sy060, 6.5, P.gold, {a: tBothEdges, glow: 12});
      drawGlowDot(g, sxHi, sy015, 6.5, P.cyan, {a: tBothEdges, glow: 12});
    }
    if (tFastEdge > 0.008) {
      const xCur = mix(sxLo, ax.x0, ease(tFastEdge));
      g.line([sxLo, sy060, xCur, sy060], P.gold, 2.4, tFastEdge * 0.9, false, false, true, 6);
      g.line([ax.x0 - 7, sy060, ax.x0 + 6, sy060], P.gold, 2.4, tFastEdge);
      safeText(g, '0.60', ax.x0 - 16, sy060, 23, 'number', {
        color: P.gold,
        align: 'right',
        a: tFastEdge,
        weight: 700,
      });
    }
    if (tSlowEdge > 0.008) {
      const xCur = mix(sxHi, ax.x0, ease(tSlowEdge));
      g.line([sxHi, sy015, xCur, sy015], P.cyan, 2.4, tSlowEdge * 0.9, false, false, true, 6);
      g.line([ax.x0 - 7, sy015, ax.x0 + 6, sy015], P.cyan, 2.4, tSlowEdge);
      safeText(g, '0.15', ax.x0 - 16, sy015, 23, 'number', {
        color: P.cyan,
        align: 'right',
        a: tSlowEdge,
        weight: 700,
      });
    }

    // 4x Height Ratio Callout between 0.60 and 0.15 (fades cleanly once speed-band P=1/6 callouts enter!)
    const aFourX = tFourX * offAt(b, 2995, 34);
    if (aFourX > 0.008) {
      drawCalloutArc(g, [sxLo + 18, sy060 + 8], [sxHi - 12, sy015 - 12], {
        bend: -0.18,
        color: P.gold,
        st: 2.6,
        a: aFourX * 0.9,
        t: tFourX,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{4\\times\\text{ denser}}`, ax.px(5.15), ax.py(0.37), 29, 'formula', {
        a: aFourX,
        glow: 10,
      });
    }

    // ---- RIGHT ANALYSIS COLUMN (x = 1495, crisp vertical stack with >= 85px gaps!) ----
    const rx = 1495;

    if (tFastEdge > 0.008) {
      g.tex(
        `f_T\\!\\left(\\tfrac{10}{3}\\right) = \\frac{3}{5} = \\textcolor{${P.gold}}{0.60}`,
        rx,
        196,
        32,
        'formula',
        {color: P.white, a: clamp(tFastEdge * 1.4), write: tFastEdge, glow: 8},
      );
    }

    if (tSlowEdge > 0.008) {
      g.tex(
        `f_T\\!\\left(\\tfrac{20}{3}\\right) = \\frac{3}{20} = \\textcolor{${P.cyan}}{0.15} \\quad (\\tfrac{1}{4}\\times)`,
        rx,
        290,
        30,
        'formula',
        {color: P.white, a: clamp(tSlowEdge * 1.4), write: tSlowEdge, glow: 8},
      );
    }

    // Horizontal Uniform Speed Ribbon [30, 60] mph showing equal 5-mph bands (SEG 06-08)
    if (tSpeedRibbon > 0.008) {
      const rbX0 = 1195;
      const rbX1 = 1795;
      const rbY = 428;
      const pxV = (v: number) => mix(rbX0, rbX1, (v - V_MIN) / V_SPAN);

      safeText(g, 'Uniform Speed Window (5 mph bands)', rx, rbY - 56, 22, 'anchor', {
        color: P.gloss,
        a: tSpeedRibbon * 0.92,
        weight: 700,
      });
      // Base cyan uniform bar
      drawQuadBand(g, rbX0, rbY - 18, rbX1, rbY + 18, {
        fill: P.cyan,
        fillAlpha: 0.14,
        line: P.gloss,
        st: 1.6,
        a: tSpeedRibbon,
      });
      // Highlighted equal 5-mph bands: [55, 60] emerald and [30, 35] cyan
      if (tFastBand > 0.008) {
        drawQuadBand(g, pxV(55), rbY - 18, pxV(60), rbY + 18, {
          fill: P.green,
          fillAlpha: 0.56,
          line: P.green,
          st: 2.4,
          a: tFastBand,
          glow: 10,
        });
      }
      if (tSlowBand > 0.008) {
        drawQuadBand(g, pxV(30), rbY - 18, pxV(35), rbY + 18, {
          fill: P.cyan,
          fillAlpha: 0.56,
          line: P.cyan,
          st: 2.4,
          a: tSlowBand,
          glow: 10,
        });
      }
      for (const vv of [30, 35, 55, 60]) {
        const sx = pxV(vv);
        g.line([sx, rbY + 18, sx, rbY + 26], P.gloss, 1.8, tSpeedRibbon * 0.9);
        safeText(g, String(vv), sx, rbY + 46, 20, 'number', {color: P.gloss, a: tSpeedRibbon * 0.92});
      }
    }

    // Quantitative Band-Mapping Comparison (SEG 07-08)
    if (tFastBand > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{[55,\\, 60]\\text{ mph}} \\;\\mapsto\\; \\textcolor{${P.green}}{\\Delta t \\approx 0.30\\text{ hr}}`,
        rx,
        544,
        29,
        'formula',
        {color: P.white, a: clamp(tFastBand * 1.4), write: tFastBand, glow: 8},
      );
    }

    if (tSlowBand > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{[30,\\, 35]\\text{ mph}} \\;\\mapsto\\; \\textcolor{${P.cyan}}{\\Delta t \\approx 0.95\\text{ hr}}`,
        rx,
        626,
        29,
        'formula',
        {color: P.white, a: clamp(tSlowBand * 1.4), write: tSlowBand, glow: 8},
      );
    }

    // Exact Total Area = 1 Integral Check (SEG 10, y = 768 -> bottom ~826 << 890)
    if (tAreaWash > 0.008) {
      g.tex(
        `\\int_{10/3}^{20/3} \\frac{20}{3\\,t^2}\\,dt = \\left[-\\frac{20}{3t}\\right]_{10/3}^{20/3} = \\textcolor{${P.gold}}{1}`,
        rx - 18,
        766,
        30,
        'formula',
        {color: P.white, a: clamp(tAreaWash * 1.4), write: clamp(tAreaWash * 1.3), glow: 10},
      );
      drawCheckMark(g, rx + 278, 766, 16, P.green, {st: 3.4, a: tAreaWash, glow: 10});
    }
  },

  // --------------------------------------------------------------------------
  // s40: Contrasting Increasing and Decreasing Maps
  // frames=4267, speechFrames=4171, holdFrames=0, maxAnimFinish<=4156
  // --------------------------------------------------------------------------
  s40_increasing_vs_decreasing_contrast: (g, b) => {
    const intro = b.intro(0.5);
    const tSpine = onAt(b, 220, 68); // 252..366: "side by side so the contrast shines"

    // Left Column: Strictly Increasing Y = X^3 (SEG 02-05)
    const tLeftCurve = onAt(b, 539, 86); // 539..721: "strictly increasing cubic Y = X^3"
    const tLeftRay = onAt(b, 943, 82); // 943..1104: "left ray Y <= y pulls back cleanly"
    const tLeftEquiv = onAt(b, 1162, 68); // 1162..1314: "to left ray X <= y^{1/3}"
    const tLeftCdf = onAt(b, 1454, 68); // 1454..1589: "F_X(g^{-1}(y))"
    const tLeftPdf = onAt(b, 1646, 70); // 1646..1753: "positive density times positive slope"

    // Right Column: Strictly Decreasing T = 200 / V (SEG 06-10)
    const tRightCurve = onAt(b, 1933, 86); // 1933..2143: "strictly decreasing hyperbola T = 200 / V"
    const tRightRay = onAt(b, 2348, 82); // 2348..2476: "left ray T <= t flips cleanly"
    const tRightEquiv = onAt(b, 2539, 68); // 2539..2701: "into right ray V >= 200 / t"
    const tRightCdf = onAt(b, 2868, 68); // 2868..3046: "1 - F_V(g^{-1}(t))"
    const tRightPdf = onAt(b, 3216, 72); // 3216..3439: "leading minus * negative slope -> positive"

    // Bottom Unifying Bridge into General Linear Transform Y = aX + b (SEG 11-12)
    const tMirrorBridge = onAt(b, 3562, 74); // 3562..3727: "every strictly monotonic curve..."
    const tLinearTeaser = onAt(b, 3972, 78); // 3972..4151: "general linear transform Y = aX + b" (finishes 4050 << 4156!)

    // Top Hero Header
    safeText(g, 'Increasing vs. Decreasing Monotonic Maps', 960, 60, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Clean Hairline Vertical Mirror Spine (ZERO boxes!)
    if (tSpine > 0.008) {
      const spBot = mix(122, 724, ease(tSpine));
      g.line([960, 122, 960, spBot], P.axis, 1.8, tSpine * 0.72, false, false, true);
    }

    // ========================================================================
    // LEFT COLUMN (cx = 490): STRICTLY INCREASING — Y = X^3
    // ========================================================================
    const lx = 490;
    const axL = createAxes2D({
      x0: 255,
      x1: 725,
      y0: 396,
      y1: 176,
      xRange: [0, 2.25],
      yRange: [0, 8.8],
    });

    if (tLeftCurve > 0.008) {
      safeText(g, 'Strictly Increasing', lx, 124, 28, 'anchor', {
        color: P.cyan,
        a: tLeftCurve,
        weight: 700,
      });
      drawAxes2D(g, axL, {a: tLeftCurve * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 38, axL.y0, 24, 'formula', {a: tLeftCurve * 0.9});
      g.tex(`\\textcolor{${P.gold}}{y}`, axL.x0, axL.y1 - 36, 24, 'formula', {a: tLeftCurve * 0.9});

      drawCurve2D(g, axL, x => x * x * x, {
        xMin: 0,
        xMax: 2.0,
        color: P.cyan,
        st: 4.2,
        a: tLeftCurve,
        t: tLeftCurve,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.cyan}}{Y = X^3}`, axL.px(0.86), axL.py(6.8), 30, 'formula', {
        a: clamp(tLeftCurve * 1.4),
        write: tLeftCurve,
        glow: 8,
      });
    }

    // Left Ray Pullback on Cubic: Y <= y -> X <= y^{1/3} (Left -> Left!)
    if (tLeftRay > 0.008) {
      const yCutL = 3.6;
      const xCutL = Math.cbrt(yCutL); // ≈ 1.533
      const sxL = axL.px(xCutL);
      const syL = axL.py(yCutL);

      drawQuadBand(g, axL.x0, syL, axL.x1, axL.y0, {fill: P.gold, fillAlpha: 0.10, a: tLeftRay});
      g.line([axL.x0, syL, sxL, syL], P.gold, 2.6, tLeftRay * 0.92, false, false, true, 6);
      g.line([sxL, syL, sxL, axL.y0], P.green, 2.6, tLeftRay * 0.94, false, false, true, 8);
      drawGlowDot(g, sxL, syL, 6.0, P.gold, {a: tLeftRay, glow: 12});

      // Left ray on y-axis (Y <= y) and preserved LEFT ray on x-axis (X <= y^{1/3})!
      g.line([axL.x0, axL.y0, axL.x0, syL], P.gold, 5.2, tLeftRay * 0.92, false, true, false, 10);
      g.line([axL.x0, axL.y0, sxL, axL.y0], P.green, 5.6, tLeftRay * 0.96, false, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{y}`, axL.x0 - 24, syL, 24, 'formula', {a: tLeftRay});
      g.tex(`\\textcolor{${P.green}}{y^{1/3}}`, sxL, axL.y0 + 30, 23, 'formula', {a: tLeftRay, glow: 6});
    }

    if (tLeftEquiv > 0.008) {
      safeText(g, 'Left Ray → Left Ray  (Order Preserved)', lx, 472, 22, 'anchor', {
        color: P.green,
        a: tLeftEquiv,
        weight: 700,
      });
      g.tex(
        `Y \\le y \\;\\Longleftrightarrow\\; \\textcolor{${P.green}}{X \\le g^{-1}(y)}`,
        lx,
        526,
        30,
        'formula',
        {color: P.white, a: clamp(tLeftEquiv * 1.4), write: tLeftEquiv, glow: 8},
      );
    }

    if (tLeftCdf > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} \\;=\\; \\textcolor{${P.cyan}}{F_X}\\!\\left(g^{-1}(y)\\right)`,
        lx,
        604,
        32,
        'formula',
        {color: P.white, a: clamp(tLeftCdf * 1.4), write: tLeftCdf, glow: 8},
      );
    }

    if (tLeftPdf > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; f_X\\!\\left(g^{-1}(y)\\right) \\cdot \\textcolor{${P.green}}{\\frac{d}{dy}g^{-1}(y)} \\;\\ge\\; 0`,
        lx,
        686,
        28,
        'formula',
        {color: P.white, a: clamp(tLeftPdf * 1.4), write: tLeftPdf, glow: 8},
      );
    }

    // ========================================================================
    // RIGHT COLUMN (cx = 1430): STRICTLY DECREASING — T = 200 / V
    // ========================================================================
    const rx = 1430;
    const axR = createAxes2D({
      x0: 1195,
      x1: 1665,
      y0: 396,
      y1: 176,
      xRange: [24, 66],
      yRange: [0, 8.0],
    });

    if (tRightCurve > 0.008) {
      safeText(g, 'Strictly Decreasing', rx, 124, 28, 'anchor', {
        color: P.coral,
        a: tRightCurve,
        weight: 700,
      });
      drawAxes2D(g, axR, {a: tRightCurve * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{v}`, axR.x1 + 38, axR.y0, 24, 'formula', {a: tRightCurve * 0.9});
      g.tex(`\\textcolor{${P.gold}}{t}`, axR.x0, axR.y1 - 36, 24, 'formula', {a: tRightCurve * 0.9});

      drawCurve2D(g, axR, timeFromSpeed, {
        xMin: V_MIN,
        xMax: V_MAX,
        color: P.gold,
        st: 4.2,
        a: tRightCurve,
        t: tRightCurve,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.gold}}{T = \\frac{200}{V}}`, axR.px(54), axR.py(6.5), 30, 'formula', {
        a: clamp(tRightCurve * 1.4),
        write: tRightCurve,
        glow: 8,
      });
    }

    // Reversed Ray Pullback on Hyperbola: T <= t -> V >= 200/t (Left -> Right!)
    if (tRightRay > 0.008) {
      const tCutR = 4.65;
      const vCutR = HIGHWAY_MILES / tCutR;
      const sxR = axR.px(vCutR);
      const syR = axR.py(tCutR);

      drawQuadBand(g, axR.x0, syR, axR.x1, axR.y0, {fill: P.gold, fillAlpha: 0.10, a: tRightRay});
      g.line([axR.x0, syR, sxR, syR], P.gold, 2.6, tRightRay * 0.92, false, false, true, 6);
      g.line([sxR, syR, sxR, axR.y0], P.coral, 2.6, tRightRay * 0.94, false, false, true, 8);
      drawGlowDot(g, sxR, syR, 6.0, P.gold, {a: tRightRay, glow: 12});

      // Left ray on t-axis (T <= t) flips into RIGHT ray on v-axis (V >= 200/t)!
      g.line([axR.x0, axR.y0, axR.x0, syR], P.gold, 5.2, tRightRay * 0.92, false, true, false, 10);
      g.line([sxR, axR.y0, axR.px(V_MAX), axR.y0], P.coral, 5.6, tRightRay * 0.96, false, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{t}`, axR.x0 - 24, syR, 24, 'formula', {a: tRightRay});
      g.tex(`\\textcolor{${P.coral}}{\\tfrac{200}{t}}`, sxR, axR.y0 + 32, 23, 'formula', {a: tRightRay, glow: 6});
    }

    if (tRightEquiv > 0.008) {
      safeText(g, 'Left Ray → Right Ray  (Order Reversed)', rx, 472, 22, 'anchor', {
        color: P.coral,
        a: tRightEquiv,
        weight: 700,
      });
      g.tex(
        `T \\le t \\;\\Longleftrightarrow\\; \\textcolor{${P.coral}}{V \\ge g^{-1}(t)}`,
        rx,
        526,
        30,
        'formula',
        {color: P.white, a: clamp(tRightEquiv * 1.4), write: tRightEquiv, glow: 8},
      );
    }

    if (tRightCdf > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_T(t)} \\;=\\; \\textcolor{${P.coral}}{1} - \\textcolor{${P.cyan}}{F_V}\\!\\left(g^{-1}(t)\\right)`,
        rx,
        604,
        32,
        'formula',
        {color: P.white, a: clamp(tRightCdf * 1.4), write: tRightCdf, glow: 8},
      );
    }

    if (tRightPdf > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{f_T(t)} \\;=\\; \\textcolor{${P.coral}}{-} f_V\\!\\left(g^{-1}(t)\\right) \\cdot \\textcolor{${P.coral}}{\\frac{d}{dt}g^{-1}(t)} \\;\\ge\\; \\textcolor{${P.green}}{0}`,
        rx,
        686,
        28,
        'formula',
        {color: P.white, a: clamp(tRightPdf * 1.4), write: tRightPdf, glow: 8},
      );
    }

    // ========================================================================
    // BOTTOM UNIFYING BRIDGE: MONOTONIC MIRROR -> GENERAL LINEAR Y = aX + b
    // ========================================================================
    if (tMirrorBridge > 0.008) {
      g.bezier([lx, 734], [lx + 60, 792], [790, 812], [848, 812], P.green, {
        st: 2.4,
        a: tMirrorBridge * 0.85,
        t: tMirrorBridge,
        arrow: true,
        glow: 8,
      });
      g.bezier([rx, 734], [rx - 60, 792], [1130, 812], [1072, 812], P.coral, {
        st: 2.4,
        a: tMirrorBridge * 0.85,
        t: tMirrorBridge,
        arrow: true,
        glow: 8,
      });
    }

    if (tLinearTeaser > 0.008) {
      g.tex(`\\textcolor{${P.green}}{a > 0}`, 690, 772, 26, 'formula', {
        a: clamp(tLinearTeaser * 1.4),
        write: tLinearTeaser,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.coral}}{a < 0}`, 1230, 772, 26, 'formula', {
        a: clamp(tLinearTeaser * 1.4),
        write: tLinearTeaser,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.purple}}{Y = aX + b}`, 960, 814, 38, 'formula', {
        a: clamp(tLinearTeaser * 1.4),
        write: tLinearTeaser,
        glow: 12,
      });
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
