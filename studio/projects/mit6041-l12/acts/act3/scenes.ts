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
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L12 Act 3
// (Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/**
 * Exact 10-student Section 1 dataset: arithmetic mean = 90.000, population variance = 10.000.
 * Sum of squared offsets = 2 * (0.36 + 2.25 + 6.25 + 12.96 + 28.18017) = 100.000 -> var = 10.000.
 */
const SEC1_DOTS: readonly {x: number; dy: number}[] = [
  {x: 90 - 5.3085, dy: -22},
  {x: 90 - 3.6, dy: -46},
  {x: 90 - 2.5, dy: -24},
  {x: 90 - 1.5, dy: -66},
  {x: 90 - 0.6, dy: -38},
  {x: 90 + 0.6, dy: -82},
  {x: 90 + 1.5, dy: -52},
  {x: 90 + 2.5, dy: -26},
  {x: 90 + 3.6, dy: -48},
  {x: 90 + 5.3085, dy: -22},
];

/**
 * Exact 20-student Section 2 dataset: arithmetic mean = 60.000, population variance = 20.000.
 * Sum of squared offsets = 2 * 200.000 = 400.000 -> var = 20.000.
 * Combined 30-student mean = 70.000, combined variance = 650/3 = 216.667.
 */
const SEC2_DOTS: readonly {x: number; dy: number}[] = [
  {x: 60 - 7.306, dy: -20},
  {x: 60 - 6.8, dy: -42},
  {x: 60 - 5.9, dy: -22},
  {x: 60 - 5.0, dy: -62},
  {x: 60 - 4.2, dy: -34},
  {x: 60 - 3.4, dy: -78},
  {x: 60 - 2.6, dy: -48},
  {x: 60 - 1.8, dy: -24},
  {x: 60 - 1.1, dy: -94},
  {x: 60 - 0.4, dy: -64},
  {x: 60 + 0.4, dy: -36},
  {x: 60 + 1.1, dy: -82},
  {x: 60 + 1.8, dy: -54},
  {x: 60 + 2.6, dy: -24},
  {x: 60 + 3.4, dy: -70},
  {x: 60 + 4.2, dy: -42},
  {x: 60 + 5.0, dy: -58},
  {x: 60 + 5.9, dy: -26},
  {x: 60 + 6.8, dy: -40},
  {x: 60 + 7.306, dy: -20},
];

/** Pure g.poly filled quadrilateral band (ZERO g.rect()!). */
function drawQuadBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.24,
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

/** Crisp 3B1B lollipop PMF stem (vertical shaft + luminous cap dot, ZERO g.rect()). */
function drawStem(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  color: string,
  {
    a = 1,
    st = 5.0,
    dotR = 8.0,
    glow = 12,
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
    drawRing(g, sx, sy1, dotR + 5.5, ringColor, {st: 2.2, a: clamp(a * 0.88), glow: glow * 0.6});
  }
}

/** Crisp 3B1B triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {
    w = 34,
    h = 28,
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
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.5, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.4, color, {a: clamp(a), glow: glow * 0.8});
}

/** Precision 3B1B caliper measuring spread symmetrically around a center (ZERO boxes). */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 16,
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
  g.line([curL, y, curR, y], color, st, clamp(a), false, true, false, glow);
  g.line([curL, y - jawH, curL, y + jawH], color, st, clamp(a), false, true, false, glow);
  g.line([curR, y - jawH, curR, y + jawH], color, st, clamp(a), false, true, false, glow);
  if (curR - curL > 26) {
    const ch = Math.min(7.5, (curR - curL) * 0.16);
    g.path(
      [
        [curL + ch, y - ch * 0.65],
        [curL + 1, y],
        [curL + ch, y + ch * 0.65],
      ],
      color,
      st * 0.85,
      clamp(a),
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
      clamp(a),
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
  {st = 3.0, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.2, a: clamp(a * 0.9), glow});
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

/** Smooth 3D Gaussian mountain height for s24 three-section landscape. */
function ridge3D(x: number, y: number, muX: number, sigX: number, muY: number, amp: number): number {
  const zx = (x - muX) / sigX;
  const zy = (y - muY) / 0.30;
  return amp * Math.exp(-0.5 * (zx * zx + zy * zy));
}

// ============================================================================
// ACT 3 SCENES (s17..s24) — Two-Section Quiz, Q2 Hold, Call-It-Z, 3D Stage #3
// ============================================================================

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s17: Tsitsiklis's Baby Example — Quiz Scores Across Two Sections
  // frames=3822, speechFrames=3783, holdFrames=0, maxAnimFinish<=3768
  // =========================================================================
  s17_quiz_sections_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tLtvTop = onAt(b, 85, 66); // SEG 01: "Law of Total Variance[85..154]"
    const tAxis = onAt(b, 268, 66); // SEG 01: "baby classroom example[287..360]"
    const tTwoSec = onAt(b, 514, 60); // SEG 02: "class split into two recitation sections[514..635]"
    const tSec1Dots = onAt(b, 677, 84); // SEG 03: "Section One has ten students[677..775]"
    const tSec1Avg = onAt(b, 815, 54); // SEG 03: "quiz average is ninety[815..866]"
    const tSec2Dots = onAt(b, 910, 84); // SEG 04: "Section Two has twenty students[910..1010]"
    const tSec2Avg = onAt(b, 1044, 54); // SEG 04: "quiz average is sixty[1044..1108]"
    const tTotal30 = onAt(b, 1141, 66); // SEG 05: "Altogether thirty students[1141..1260]"
    const tPickOne = onAt(b, 1366, 72); // SEG 06: "picks one student uniformly at random[1366..1535]"
    const tVarX = onAt(b, 1730, 60); // SEG 07: "capital X is that student's quiz score[1730..1845]"
    const tVarY = onAt(b, 1866, 60); // SEG 07: "capital Y is their section number[1866..1960]"

    // Clean phaseSwap below the axis: retire setup tags -> reveal direct mean computation
    const tCalcSwap = onAt(b, 2026, 66); // SEG 08: "First calculate the ordinary unconditional mean[2026..2230]"
    const [setupBotOut, calcBotIn] = phaseSwap(tCalcSwap);
    const tDirectEx = onAt(b, 2153, 54); // SEG 08: "mean E of X directly[2153..2240]"
    const tTot900 = onAt(b, 2290, 72); // SEG 09: "Ten students in Section One total nine hundred[2290..2415]"
    const tTot1200 = onAt(b, 2458, 72); // SEG 09: "twenty in Section Two total twelve hundred[2458..2570]"
    const tDiv2100 = onAt(b, 2626, 72); // SEG 10: "Dividing twenty one hundred by thirty[2626..2780]"
    const tLock70 = onAt(b, 2870, 72); // SEG 10: "average cleanly at seventy[2870..2965]"
    const [fracOut, eq70In] = phaseSwap(tLock70);
    const tHalf75 = onAt(b, 3068, 66); // SEG 11: "not sit halfway between ninety and sixty[3068..3210]"
    const tPullDown = onAt(b, 3258, 72); // SEG 11: "larger section pulls the mean downward[3258..3375]"
    const tBenchLock = onAt(b, 3440, 72); // SEG 12: "benchmark seventy locked in[3440..3512 <= 3768]"

    // Top Header (phase-swaps cleanly when two sections are introduced!)
    const [hdr1Out, hdr2In] = phaseSwap(tTwoSec);
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Making Total Variance Vivid', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Classroom Quiz  ·  Two Recitation Sections', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // Subtle top LTV formula reminder (recedes gently once classroom calculation begins)
    if (tLtvTop > 0.005) {
      const ltvDim = mix(0.95, 0.42, ease(tCalcSwap));
      g.tex(
        `\\operatorname{var}(X) = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
        960,
        118,
        28,
        'formula',
        {color: P.white, a: clamp(tLtvTop * 1.4) * ltvDim, write: tLtvTop, glow: 6},
      );
    }

    // ---- HERO SCORE AXIS (x = 40..102, y0 = 496) ----
    const ax = createAxes2D({
      x0: 210,
      x1: 1710,
      y0: 496,
      y1: 250,
      xRange: [40, 102],
      yRange: [0, 1],
    });
    if (tAxis > 0.005) {
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.5, tAxis * 0.9, true, true);
      for (const tk of [50, 60, 70, 80, 90, 100]) {
        const sx = ax.px(tk);
        g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gloss, 1.8, tAxis * 0.85);
        const aTk = tAxis * 0.9 * (tk === 70 ? 1 - ease(tLock70) : 1);
        if (aTk > 0.005) {
          g.tex(`${tk}`, sx, ax.y0 + 30, 22, 'formula', {color: P.gloss, a: aTk});
        }
      }
      safeText(g, 'Score', ax.x1 + 56, ax.y0, 22, 'gloss', {color: P.gloss, a: tAxis * 0.88});
    }

    // Subtle open section boundary marker during SEG 02 ("split into two recitation sections")
    const splitA = tTwoSec * offAt(b, 2000, 54);
    if (splitA > 0.008) {
      const sx75 = ax.px(75);
      g.line([sx75, 272, sx75, ax.y0 - 12], P.axis, 1.4, splitA * 0.55, false, false, true);
    }

    // ---- SECTION 1 CONSTELLATION: 10 Bright Cyan Student Dots Centered Exactly at 90 ----
    if (tSec1Dots > 0.005) {
      const px90 = ax.px(90);
      const hi90 = ease(tTot900) * offAt(b, 2450, 48);
      SEC1_DOTS.forEach((dot, idx) => {
        const prog = ease(clamp(tSec1Dots * 1.5 - (idx / SEC1_DOTS.length) * 0.5));
        if (prog <= 0.01) return;
        const sx = ax.px(dot.x);
        const sy = ax.y0 + dot.dy * prog;
        drawGlowDot(g, sx, sy, mix(7.2, 9.2, hi90) * prog, P.cyan, {
          a: prog * 0.96,
          glow: mix(10, 16, hi90),
          main: true,
        });
      });

      safeText(g, 'Section 1', px90, 234, 27, 'anchor', {color: P.cyan, a: tSec1Dots, weight: 700});
      g.tex(`n_1 = 10`, px90 - 78, 282, 24, 'formula', {
        color: P.lightCyan,
        a: clamp(tSec1Dots * 1.4),
        write: tSec1Dots,
      });

      if (tSec1Avg > 0.005) {
        g.line([px90, 320, px90, ax.y0], P.cyan, 2.2, tSec1Avg * 0.72, false, false, true);
        g.tex(`\\textcolor{${P.cyan}}{\\text{avg} = 90}`, px90 + 68, 282, 24, 'formula', {
          a: clamp(tSec1Avg * 1.4),
          write: tSec1Avg,
          glow: 8,
        });
      }
    }

    // ---- SECTION 2 CONSTELLATION: 20 Warm Gold Student Dots Centered Exactly at 60 ----
    if (tSec2Dots > 0.005) {
      const px60 = ax.px(60);
      const hi60 = Math.max(ease(tTot1200) * offAt(b, 2610, 48), ease(tPullDown) * 0.85);
      SEC2_DOTS.forEach((dot, idx) => {
        const prog = ease(clamp(tSec2Dots * 1.55 - (idx / SEC2_DOTS.length) * 0.55));
        if (prog <= 0.01) return;
        const sx = ax.px(dot.x);
        const sy = ax.y0 + dot.dy * prog;
        drawGlowDot(g, sx, sy, mix(7.2, 9.2, hi60) * prog, P.gold, {
          a: prog * 0.96,
          glow: mix(10, 16, hi60),
          main: true,
        });
      });

      safeText(g, 'Section 2', px60, 234, 27, 'anchor', {color: P.gold, a: tSec2Dots, weight: 700});
      g.tex(`n_2 = 20`, px60 - 78, 282, 24, 'formula', {
        color: P.gold,
        a: clamp(tSec2Dots * 1.4),
        write: tSec2Dots,
      });

      if (tSec2Avg > 0.005) {
        g.line([px60, 320, px60, ax.y0], P.gold, 2.2, tSec2Avg * 0.72, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{\\text{avg} = 60}`, px60 + 68, 282, 24, 'formula', {
          a: clamp(tSec2Avg * 1.4),
          write: tSec2Avg,
          glow: 8,
        });
      }
    }

    // ---- UNIFORM RANDOM STUDENT PICK SPOTLIGHT (SEG 06-07, fades cleanly before calc phase) ----
    const pickA = tPickOne * setupBotOut;
    if (pickA > 0.008) {
      const chosen = SEC1_DOTS[5]; // (90.6, dy=-82) — cleanly visible top student dot
      const cx = ax.px(chosen.x);
      const cy = ax.y0 + chosen.dy;
      drawRing(g, cx, cy, 17, P.white, {st: 2.6, a: pickA, glow: 14});
      drawCalloutArc(g, [cx + 22, cy - 12], [cx + 124, cy - 42], {
        bend: -0.22,
        color: P.white,
        st: 2.0,
        a: pickA * 0.9,
        t: tPickOne,
        arrow: true,
        glow: 6,
      });
      g.tex(`P = \\frac{1}{30}`, cx + 186, cy - 46, 24, 'formula', {
        color: P.white,
        a: pickA,
        glow: 8,
      });
    }

    // ---- LOWER STAGE PHASE 1 (f = 1141..2060): Total 30 Brace + Random Variables X & Y ----
    if (setupBotOut > 0.005) {
      if (tTotal30 > 0.005) {
        const a30 = tTotal30 * setupBotOut;
        const bx0 = ax.px(52.5);
        const bx1 = ax.px(95.5);
        drawBrace(g, bx0, bx1, 558, {dir: 'down', depth: 18, color: P.gloss, st: 2.2, a: a30, glow: 4});
        g.tex(`\\textcolor{${P.gold}}{20} + \\textcolor{${P.cyan}}{10} = 30\\;\\text{Students}`, (bx0 + bx1) * 0.5, 616, 28, 'formula', {
          color: P.white,
          a: clamp(tTotal30 * 1.4) * setupBotOut,
          write: tTotal30,
          glow: 6,
        });
      }

      if (tVarX > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{X} = \\text{Student's Quiz Score}`, 560, 728, 30, 'formula', {
          color: P.white,
          a: clamp(tVarX * 1.4) * setupBotOut,
          write: tVarX,
          glow: 10,
        });
      }
      if (tVarY > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{Y} \\in \\{1, 2\\} = \\text{Section Number}`, 1360, 728, 30, 'formula', {
          color: P.white,
          a: clamp(tVarY * 1.4) * setupBotOut,
          write: tVarY,
          glow: 10,
        });
      }
    }

    // ---- LOWER STAGE PHASE 2 (f = 2065..3822): Direct Overall Mean E[X] = 70 ----
    if (calcBotIn > 0.005) {
      if (tDirectEx > 0.005) {
        safeText(g, 'Direct Unconditional Average', 960, 606, 25, 'anchor', {
          color: P.green,
          a: tDirectEx * calcBotIn,
          weight: 700,
        });
      }

      if (tTot900 > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{10 \\times 90 = 900\\text{ pts}}`, 1440, 654, 27, 'formula', {
          a: clamp(tTot900 * 1.4) * calcBotIn,
          write: tTot900,
          glow: 8,
        });
      }
      if (tTot1200 > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{20 \\times 60 = 1200\\text{ pts}}`, 480, 654, 27, 'formula', {
          a: clamp(tTot1200 * 1.4) * calcBotIn,
          write: tTot1200,
          glow: 8,
        });
      }

      // Exact fraction equation at y = 766 (phaseSwap locks "= 70" strictly ON "seventy[2945]"!)
      if (tDiv2100 > 0.005 && fracOut > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{\\mathbb{E}[X]} = \\frac{\\textcolor{${P.cyan}}{900} + \\textcolor{${P.gold}}{1200}}{30} = \\frac{2100}{30}`,
          960,
          766,
          36,
          'formula',
          {color: P.white, a: clamp(tDiv2100 * 1.4) * calcBotIn * fracOut, write: tDiv2100, glow: 8},
        );
      }
      if (eq70In > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{\\mathbb{E}[X]} = \\frac{\\textcolor{${P.cyan}}{900} + \\textcolor{${P.gold}}{1200}}{30} = \\frac{2100}{30} = \\textcolor{${P.green}}{70}`,
          960,
          766,
          38,
          'formula',
          {color: P.white, a: eq70In, glow: 12},
        );
      }
    }

    // ---- EMERALD FULCRUM LOCKED AT 70 + MIDPOINT 75 CONTRAST (SEG 10-12) ----
    if (tLock70 > 0.005) {
      const px70 = ax.px(70);
      const u70 = ease(tLock70);
      g.line([px70, 344, px70, ax.y0], P.green, 2.8, u70 * 0.92, false, false, true, 10);
      drawFulcrum(g, px70, ax.y0, {w: 30 * u70, h: 24 * u70, color: P.green, a: u70, glow: 12});
      g.tex(`\\textcolor{${P.green}}{70}`, px70, ax.y0 + 48, 25, 'formula', {a: u70, glow: 10});

      if (tBenchLock > 0.005) {
        drawRing(g, px70, ax.y0, 22 * ease(tBenchLock), P.green, {st: 2.2, a: tBenchLock * 0.85, glow: 12});
        drawCheckMark(g, 1345, 766, 18, P.green, {st: 3.0, a: tBenchLock, glow: 10});
      }
    }

    if (tHalf75 > 0.005) {
      const px75 = ax.px(75);
      const px70 = ax.px(70);
      g.line([px75, 362, px75, ax.y0], P.coral, 2.0, tHalf75 * 0.65, false, false, true);
      drawCross(g, px75, 348, 10, P.coral, {st: 2.6, a: tHalf75 * 0.88, glow: 6});
      g.tex(`\\textcolor{${P.coral}}{75}`, px75 + 28, 348, 22, 'formula', {a: tHalf75 * 0.88});

      if (tPullDown > 0.005) {
        drawCalloutArc(g, [px75 - 6, 396], [px70 + 8, 396], {
          bend: 0.32,
          color: P.gold,
          st: 3.0,
          a: tPullDown,
          t: tPullDown,
          arrow: true,
          glow: 10,
        });
        safeText(g, 'Pulled Left by 20', px75 + 114, 418, 20, 'gloss', {
          color: P.gold,
          a: tPullDown * 0.94,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s18: Section Means as Numbers vs. the Random Variable E[X | Y]
  // frames=4323, speechFrames=4284, holdFrames=0, maxAnimFinish<=4269
  // =========================================================================
  s18_section_cond_exp_rv: (g, b) => {
    const intro = b.intro(0.5);
    const tNumHdr = onAt(b, 487, 60); // SEG 02: "elementary numerical version[503..640]"
    const tY1Focus = onAt(b, 847, 72); // SEG 03: "from Section One, capital Y equals one[847..995]"
    const tFulc90 = onAt(b, 1230, 60); // SEG 04: "average score is ninety[1243..1295]"
    const tEqY1 = onAt(b, 1384, 72); // SEG 05: "E of X given Y equals one is ninety[1384..1540]"
    const tY2Focus = onAt(b, 1612, 72); // SEG 05: "E of X given Y equals two is sixty[1612..1765]"
    const tStepBack = onAt(b, 1878, 78); // SEG 06: "step back to abstract random variable version[1878..2150]"
    const tProbY1 = onAt(b, 2425, 72); // SEG 07: "Y equals one with probability one third[2425..2560]"
    const tProbY2 = onAt(b, 2801, 72); // SEG 08: "Y equals two with probability two thirds[2801..2940]"
    const tPmfAxes = onAt(b, 3041, 72); // SEG 09: "E of X given Y is a crisp two valued random variable[3041..3240]"
    const tStem90 = onAt(b, 3301, 72); // SEG 10: "equals ninety with probability one third[3301..3400]"
    const tStem60 = onAt(b, 3438, 72); // SEG 10: "sixty with probability two thirds[3438..3545]"
    const tStemsGlow = onAt(b, 3611, 72); // SEG 11: "Two glowing stems capture its entire distribution[3611..3800]"
    const tFinalLock = onAt(b, 4030, 84); // SEG 12: "takes one value or the other with those exact weights[4030..4114 <= 4269]"

    safeText(g, 'Plain Numbers  vs.  Random Variable', 960, 56, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x = 95..915): 30 Student Dots & Numerical Conditional Expectations ----
    if (tNumHdr > 0.005) {
      safeText(g, 'Conditioned on Fixed Section  ·  Numbers', 505, 128, 25, 'anchor', {
        color: P.cyan,
        a: tNumHdr,
        weight: 700,
      });
    }

    const axDots = createAxes2D({
      x0: 125,
      x1: 885,
      y0: 446,
      y1: 230,
      xRange: [44, 102],
      yRange: [0, 1],
    });
    g.line([axDots.x0, axDots.y0, axDots.x1 + 18, axDots.y0], P.gloss, 2.2, intro * 0.88, true, true);
    for (const tk of [50, 60, 70, 80, 90, 100]) {
      const sx = axDots.px(tk);
      g.line([sx, axDots.y0 - 5, sx, axDots.y0 + 6], P.gloss, 1.6, intro * 0.8);
      g.tex(`${tk}`, sx, axDots.y0 + 36, 20, 'formula', {color: P.gloss, a: intro * 0.88});
    }

    // Smooth non-snapping spotlight alpha for Section 1 vs Section 2
    const uY1 = ease(tY1Focus);
    const uY2 = ease(tY2Focus);
    const uUnfreeze = ease(tStepBack);
    const sec1A = mix(mix(1.0, 0.28, uY2), 1.0, uUnfreeze);
    const sec2A = mix(mix(1.0, 0.24, uY1), 1.0, Math.max(uY2, uUnfreeze));

    SEC2_DOTS.forEach(dot => {
      drawGlowDot(g, axDots.px(dot.x), axDots.y0 + dot.dy * 0.9, 5.8, P.gold, {
        a: intro * sec2A * 0.94,
        glow: 8 * sec2A,
      });
    });
    SEC1_DOTS.forEach(dot => {
      drawGlowDot(g, axDots.px(dot.x), axDots.y0 + dot.dy * 0.9, 5.8, P.cyan, {
        a: intro * sec1A * 0.94,
        glow: 8 * sec1A,
      });
    });

    // Section Y = 1 & Y = 2 tags above clusters
    const px60 = axDots.px(60);
    const px90 = axDots.px(90);
    if (tY1Focus > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{Y = 1}`, px90, 232, 26, 'formula', {a: tY1Focus * sec1A, glow: 8});
      g.tex(`10\\text{ students}`, px90, 272, 20, 'formula', {color: P.lightCyan, a: tY1Focus * sec1A * 0.9});
    }
    if (tY2Focus > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{Y = 2}`, px60, 232, 26, 'formula', {a: tY2Focus * sec2A, glow: 8});
      g.tex(`20\\text{ students}`, px60, 272, 20, 'formula', {color: P.gold, a: tY2Focus * sec2A * 0.9});
    }

    // Individual section fulcrums at 90 and 60 (compact h=15 clears tick labels cleanly!)
    if (tFulc90 > 0.005) {
      g.line([px90, 304, px90, axDots.y0], P.cyan, 2.0, tFulc90 * sec1A * 0.72, false, false, true);
      drawFulcrum(g, px90, axDots.y0, {w: 20, h: 15, color: P.cyan, a: tFulc90 * sec1A, glow: 10});
    }
    if (tY2Focus > 0.005) {
      g.line([px60, 304, px60, axDots.y0], P.gold, 2.0, tY2Focus * sec2A * 0.72, false, false, true);
      drawFulcrum(g, px60, axDots.y0, {w: 20, h: 15, color: P.gold, a: tY2Focus * sec2A, glow: 10});
    }

    // Lower-left numerical conditional expectation equations (y = 580..760)
    if (tEqY1 > 0.005) {
      g.tex(
        `\\mathbb{E}[X \\mid \\textcolor{${P.cyan}}{Y = 1}] \\;=\\; \\textcolor{${P.cyan}}{90}`,
        460,
        594,
        36,
        'formula',
        {color: P.white, a: clamp(tEqY1 * 1.4), write: tEqY1, glow: 10},
      );
      safeText(g, 'Fixed Number', 775, 594, 21, 'gloss', {color: P.lightCyan, a: tEqY1 * 0.88});
    }
    if (tY2Focus > 0.005) {
      g.tex(
        `\\mathbb{E}[X \\mid \\textcolor{${P.gold}}{Y = 2}] \\;=\\; \\textcolor{${P.gold}}{60}`,
        460,
        694,
        36,
        'formula',
        {color: P.white, a: clamp(tY2Focus * 1.4), write: tY2Focus, glow: 10},
      );
      safeText(g, 'Fixed Number', 775, 694, 21, 'gloss', {color: P.gold, a: tY2Focus * 0.88});
    }

    // ---- RIGHT STAGE (x = 990..1850): Abstract Random Variable E[X | Y] & Exact Two-Stem PMF ----
    if (tStepBack > 0.005) {
      g.line([956, 120, 956, 830], P.axis, 1.4, tStepBack * 0.52, false, false, true);
      safeText(g, 'Before Observing Y  ·  Random Variable', 1425, 128, 25, 'anchor', {
        color: P.green,
        a: tStepBack,
        weight: 700,
      });
    }

    // Section selection probabilities using uniform P(...)
    if (tProbY1 > 0.005) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{Y = 1}) = \\frac{10}{30} = \\textcolor{${P.cyan}}{\\frac{1}{3}}`,
        1210,
        228,
        30,
        'formula',
        {color: P.white, a: clamp(tProbY1 * 1.4), write: tProbY1, glow: 8},
      );
    }
    if (tProbY2 > 0.005) {
      g.tex(
        `P(\\textcolor{${P.gold}}{Y = 2}) = \\frac{20}{30} = \\textcolor{${P.gold}}{\\frac{2}{3}}`,
        1640,
        228,
        30,
        'formula',
        {color: P.white, a: clamp(tProbY2 * 1.4), write: tProbY2, glow: 8},
      );
    }

    // Exact Two-Stem PMF Plot of E[X | Y] (exact 2:1 height ratio: 2/3 at 60 vs 1/3 at 90!)
    if (tPmfAxes > 0.005) {
      const axPmf = createAxes2D({
        x0: 1125,
        x1: 1765,
        y0: 716,
        y1: 392,
        xRange: [44, 106],
        yRange: [0, 0.82],
      });
      drawAxes2D(g, axPmf, {a: tPmfAxes * 0.9, gridAlpha: 0, xTicks: [], yTicks: []});

      // Exact y-axis fraction ticks (1/3 and 2/3)
      const yOneThird = axPmf.py(1 / 3);
      const yTwoThirds = axPmf.py(2 / 3);
      g.line([axPmf.x0 - 6, yOneThird, axPmf.x0 + 5, yOneThird], P.gloss, 1.8, tPmfAxes * 0.85);
      g.line([axPmf.x0 - 6, yTwoThirds, axPmf.x0 + 5, yTwoThirds], P.gloss, 1.8, tPmfAxes * 0.85);
      g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{3}}`, axPmf.x0 - 34, yOneThird, 24, 'formula', {a: tPmfAxes});
      g.tex(`\\textcolor{${P.gold}}{\\frac{2}{3}}`, axPmf.x0 - 34, yTwoThirds, 24, 'formula', {a: tPmfAxes});

      // Exact x-axis ticks at 60 and 90
      for (const xv of [60, 90]) {
        const sx = axPmf.px(xv);
        g.line([sx, axPmf.y0 - 5, sx, axPmf.y0 + 7], P.gloss, 1.8, tPmfAxes * 0.85);
        g.tex(`${xv}`, sx, axPmf.y0 + 30, 24, 'formula', {color: xv === 90 ? P.cyan : P.gold, a: tPmfAxes});
      }

      g.tex(`\\text{PMF of }\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}`, 1445, 330, 30, 'formula', {
        color: P.white,
        a: clamp(tPmfAxes * 1.4),
        write: tPmfAxes,
        glow: 10,
      });

      const glowBoost = mix(10, 18, ease(tStemsGlow));

      // Cyan stem at 90 (height 1/3)
      if (tStem90 > 0.005) {
        const sx90 = axPmf.px(90);
        if (tStemsGlow > 0.005) {
          g.line([axPmf.x0, yOneThird, sx90, yOneThird], P.cyan, 1.6, tStemsGlow * 0.45, false, false, true);
        }
        drawStem(g, axPmf, 90, 1 / 3, P.cyan, {
          a: tStem90,
          grow: ease(tStem90),
          st: 6.2,
          dotR: 9.0,
          glow: glowBoost,
        });
        g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{3}}`, sx90, yOneThird - 56, 26, 'formula', {
          a: tStem90,
          glow: 8,
        });
        if (tStemsGlow > 0.005) {
          drawRing(g, sx90, yOneThird, 17, P.cyan, {st: 2.2, a: tStemsGlow * 0.85, glow: 10});
        }
      }

      // Gold stem at 60 (height 2/3 — exact 2x taller!)
      if (tStem60 > 0.005) {
        const sx60 = axPmf.px(60);
        if (tStemsGlow > 0.005) {
          g.line([axPmf.x0, yTwoThirds, sx60, yTwoThirds], P.gold, 1.6, tStemsGlow * 0.45, false, false, true);
        }
        drawStem(g, axPmf, 60, 2 / 3, P.gold, {
          a: tStem60,
          grow: ease(tStem60),
          st: 6.2,
          dotR: 9.0,
          glow: glowBoost,
        });
        g.tex(`\\textcolor{${P.gold}}{\\frac{2}{3}}`, sx60, yTwoThirds - 56, 26, 'formula', {
          a: tStem60,
          glow: 8,
        });
        if (tStemsGlow > 0.005) {
          drawRing(g, sx60, yTwoThirds, 17, P.gold, {st: 2.2, a: tStemsGlow * 0.85, glow: 10});
        }
      }

      if (tFinalLock > 0.005) {
        safeText(g, 'Two-Valued Distribution  ·  Exact Weights', 1445, 804, 23, 'anchor', {
          color: P.green,
          a: tFinalLock,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s19: Verifying the Law of Iterated Expectations on Section Means
  // frames=3647, speechFrames=3608, holdFrames=0, maxAnimFinish<=3593
  // =========================================================================
  s19_section_lie_verification: (g, b) => {
    const intro = b.intro(0.5);
    const tCompute = onAt(b, 260, 60); // SEG 01: "compute its expectation[282..340]"
    const tWeight = onAt(b, 412, 66); // SEG 02: "Weight each value by its exact probability[412..600]"
    const tTerm90 = onAt(b, 665, 60); // SEG 03: "one third times ninety[685..760]"
    const tVal30 = onAt(b, 770, 54); // SEG 03: "contributes thirty[770..830]"
    const tTerm60 = onAt(b, 880, 60); // SEG 04: "two thirds times sixty[900..975]"
    const tVal40 = onAt(b, 980, 54); // SEG 04: "contributes forty[980..1040]"
    const tAdd3040 = onAt(b, 1099, 60); // SEG 05: "Add thirty plus forty[1099..1170]"
    const tFulcShow = onAt(b, 1205, 54); // SEG 05: "golden fulcrum[1212..1260]"
    const tFulcGlide = onAt(b, 1231, 114); // SEG 05: "balances squarely at seventy[1256..1345]"
    const tEq70 = onAt(b, 1286, 66); // SEG 05: lock "= 70" right on "seventy[1340]"
    const tMatchDirect = onAt(b, 1502, 72); // SEG 06: "matches direct class average seventy[1502..1720]"
    const tDemystify = onAt(b, 1936, 72); // SEG 07: "Law of Iterated Expectations[1951..2035]"
    const tShares = onAt(b, 2483, 72); // SEG 09-10: "combining section averages ... share of students[2483..2740]"
    const tPull2x = onAt(b, 2970, 78); // SEG 11: "Section Two holds two thirds and pulls twice as hard[2970..3135]"
    const tArm20 = onAt(b, 3259, 66); // SEG 12: "lever arm twenty times one third[3259..3350]"
    const tArm10 = onAt(b, 3392, 66); // SEG 12: "lever arm ten times two thirds[3392..3480]"
    const tTorqueEq = onAt(b, 3462, 72); // SEG 12: "balancing perfectly at seventy[3462..3534 <= 3593]"

    safeText(g, 'Law of Iterated Expectations  ·  Balance Lever', 960, 56, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER EQUATION SLOT (y = 148) — STRICT 4-STAGE phaseSwap (ZERO OVERLAP, ZERO SPOILERS!) ----
    const [e0Out, e1In] = phaseSwap(tAdd3040);
    const [e1Out, e2In] = phaseSwap(tEq70);
    const [e2Out, e3In] = phaseSwap(tDemystify);

    if (tCompute > 0.005 && e0Out > 0.005) {
      g.tex(
        `\\mathbb{E}\\bigl[\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}\\bigr] \\;=\\; \\sum_v v \\, P\\bigl(\\mathbb{E}[X \\mid Y] = v\\bigr)`,
        960,
        148,
        34,
        'formula',
        {color: P.white, a: clamp(tCompute * 1.4) * e0Out, write: tCompute, glow: 8},
      );
    }
    if (e1In > 0.005 && e1Out > 0.005) {
      g.tex(
        `\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr] \\;=\\; \\textcolor{${P.cyan}}{\\tfrac{1}{3}(90)} + \\textcolor{${P.gold}}{\\tfrac{2}{3}(60)} \\;=\\; \\textcolor{${P.cyan}}{30} + \\textcolor{${P.gold}}{40}`,
        960,
        148,
        36,
        'formula',
        {color: P.white, a: e1In * e1Out, glow: 10},
      );
    }
    if (e2In > 0.005 && e2Out > 0.005) {
      g.tex(
        `\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr] \\;=\\; \\textcolor{${P.cyan}}{30} + \\textcolor{${P.gold}}{40} \\;=\\; \\textcolor{${P.gold}}{70}`,
        960,
        148,
        40,
        'formula',
        {color: P.white, a: e2In * e2Out, glow: 14},
      );
    }
    if (e3In > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr]} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}[X]} \\;=\\; \\textcolor{${P.gold}}{70}`,
        960,
        148,
        42,
        'formula',
        {color: P.white, a: e3In, glow: 14},
      );
    }

    // ---- HERO HORIZONTAL BALANCE BEAM & TWO EXACT STEMS (xRange=[46, 104], exact lever arm ratio 10 : 20!) ----
    const ax = createAxes2D({
      x0: 290,
      x1: 1630,
      y0: 540,
      y1: 266,
      xRange: [46, 104],
      yRange: [0, 0.85],
    });

    const sx60 = ax.px(60);
    const sx70 = ax.px(70);
    const sx90 = ax.px(90);
    const yOneThird = ax.py(1 / 3);
    const yTwoThirds = ax.py(2 / 3);

    // Sleek metallic balance beam spanning [50, 100]
    g.line([ax.px(50), ax.y0, ax.px(100), ax.y0], P.gloss, 5.2, intro * 0.94, false, true, false, 6);
    for (const tk of [50, 60, 70, 80, 90, 100]) {
      const tx = ax.px(tk);
      g.line([tx, ax.y0 - 6, tx, ax.y0 + 7], P.white, 1.8, intro * 0.78);
      const aTk = intro * (tk === 70 ? 0.9 * (1 - ease(tFulcShow)) : 0.9);
      if (aTk > 0.005) {
        g.tex(`${tk}`, tx, ax.y0 + 28, 22, 'formula', {
          color: tk === 60 ? P.gold : tk === 90 ? P.cyan : P.gloss,
          a: aTk,
        });
      }
    }

    // Two exact stems: 2/3 at 60 (gold) and 1/3 at 90 (cyan)
    const ringW = ease(tWeight);
    drawStem(g, ax, 60, 2 / 3, P.gold, {a: intro, st: 6.4, dotR: 9.5, glow: mix(10, 16, ringW)});
    drawStem(g, ax, 90, 1 / 3, P.cyan, {a: intro, st: 6.4, dotR: 9.5, glow: mix(10, 16, ringW)});
    if (ringW > 0.01) {
      drawRing(g, sx60, yTwoThirds, 18, P.gold, {st: 2.2, a: ringW * 0.82, glow: 8});
      drawRing(g, sx90, yOneThird, 18, P.cyan, {st: 2.2, a: ringW * 0.82, glow: 8});
    }

    // Stem height fraction tags cleanly outside each stem (never overlapping contribution formulas!)
    g.tex(`\\textcolor{${P.gold}}{\\frac{2}{3}}`, sx60 - 44, yTwoThirds, 26, 'formula', {a: intro, glow: 6});
    g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{3}}`, sx90 + 44, yOneThird, 26, 'formula', {a: intro, glow: 6});

    // Contribution readouts cleanly above each stem (phaseSwap avoids early "30" and "40" spoilers!)
    const [c90Out, c90ValIn] = phaseSwap(tVal30);
    if (tTerm90 > 0.005 && c90Out > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{3} \\times 90}`, sx90, yOneThird - 54, 28, 'formula', {
        a: clamp(tTerm90 * 1.4) * c90Out,
        write: tTerm90,
        glow: 8,
      });
    }
    if (c90ValIn > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{3} \\times 90 = 30}`, sx90, yOneThird - 54, 28, 'formula', {
        a: c90ValIn,
        glow: 10,
      });
    }

    const [c60Out, c60ValIn] = phaseSwap(tVal40);
    if (tTerm60 > 0.005 && c60Out > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{2}{3} \\times 60}`, sx60, yTwoThirds - 54, 28, 'formula', {
        a: clamp(tTerm60 * 1.4) * c60Out,
        write: tTerm60,
        glow: 8,
      });
    }
    if (c60ValIn > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{2}{3} \\times 60 = 40}`, sx60, yTwoThirds - 54, 28, 'formula', {
        a: c60ValIn,
        glow: 10,
      });
    }

    // ---- GOLDEN FULCRUM GLIDING SMOOTHLY TO EXACT 70 (SEG 05!) ----
    if (tFulcShow > 0.005) {
      const fx = mix(ax.px(75), sx70, ease(tFulcGlide));
      drawFulcrum(g, fx, ax.y0 + 3, {w: 40, h: 34, color: P.gold, fillAlpha: 0.42, a: tFulcShow, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{70}`, fx, ax.y0 + 62, 28, 'formula', {
        a: tFulcShow * ease(tFulcGlide),
        glow: 10,
      });
    }

    // ---- DIRECT MATCH VERIFICATION (SEG 06, retires cleanly before torque levers arrive!) ----
    const matchVis = tMatchDirect * offAt(b, 3175, 54);
    if (matchVis > 0.008) {
      drawCheckMark(g, 708, 686, 19, P.green, {st: 3.0, a: matchVis, glow: 10});
      g.tex(`\\text{Matches Direct Class Average: }\\; \\textcolor{${P.green}}{\\mathbb{E}[X] = 70}`, 1030, 686, 28, 'formula', {
        color: P.white,
        a: matchVis,
        glow: 8,
      });
    }

    // ---- SECTION SHARE & 2x PULL FORCE ARROWS (SEG 09-11) ----
    if (tShares > 0.005) {
      const shareOut = offAt(b, 3190, 54);
      const aSh = tShares * shareOut;
      if (aSh > 0.008) {
        safeText(g, 'Share: 20 / 30', sx60, 616, 21, 'gloss', {color: P.gold, a: aSh, weight: 700});
        safeText(g, 'Share: 10 / 30', sx90, 616, 21, 'gloss', {color: P.cyan, a: aSh, weight: 700});
      }
    }

    if (tPull2x > 0.005) {
      const uP = ease(tPull2x);
      // 2x thicker double-pull gold vector at 60 vs 1x cyan vector at 90 (drawn cleanly along outer stem sides!)
      g.line([sx60 - 16, ax.y0 - 108, sx60 - 16, ax.y0 - 108 + 86 * uP], P.gold, 5.2, tPull2x * 0.92, true, true, false, 12);
      g.line([sx90 + 16, ax.y0 - 70, sx90 + 16, ax.y0 - 70 + 48 * uP], P.cyan, 3.0, tPull2x * 0.85, true, true, false, 8);
      safeText(g, '2x Pull', sx60 - 74, ax.y0 - 62, 22, 'anchor', {color: P.gold, a: tPull2x, weight: 700});
      safeText(g, '1x Pull', sx90 + 74, ax.y0 - 46, 22, 'anchor', {color: P.cyan, a: tPull2x, weight: 700});
    }

    // ---- EXACT 10 : 20 LEVER ARM BRACES & TORQUE BALANCE EQUATION (SEG 12!) ----
    if (tArm20 > 0.005) {
      drawBrace(g, sx70 + 14, sx90, ax.y0 + 76, {dir: 'down', depth: 18, color: P.cyan, st: 2.6, a: tArm20, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{\\text{Arm} = 20}`, (sx70 + sx90) * 0.5, ax.y0 + 128, 25, 'formula', {
        a: clamp(tArm20 * 1.4),
        write: tArm20,
        glow: 8,
      });
    }

    if (tArm10 > 0.005) {
      drawBrace(g, sx60, sx70 - 14, ax.y0 + 76, {dir: 'down', depth: 18, color: P.gold, st: 2.6, a: tArm10, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\text{Arm} = 10}`, (sx60 + sx70) * 0.5, ax.y0 + 128, 25, 'formula', {
        a: clamp(tArm10 * 1.4),
        write: tArm10,
        glow: 8,
      });
    }

    if (tTorqueEq > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{20 \\cdot \\tfrac{1}{3}} \\;=\\; \\textcolor{${P.gold}}{10 \\cdot \\tfrac{2}{3}} \\;=\\; \\frac{20}{3}`,
        960,
        782,
        36,
        'formula',
        {color: P.white, a: clamp(tTorqueEq * 1.4), write: tTorqueEq, glow: 12},
      );
    }
  },

  // =========================================================================
  // s20: Measuring Spread of the Section Means — var(E[X | Y])
  // frames=3737, speechFrames=3698, holdFrames=0, maxAnimFinish<=3683
  // Exact 1:1 geometric squares: 150x150 (area 100) vs 300x300 (area 400)!
  // =========================================================================
  s20_var_of_cond_exp_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tVarTitle = onAt(b, 676, 72); // SEG 02: "var of E of X given Y[676..760]"
    const tDefVar = onAt(b, 871, 66); // SEG 03: "textbook definition of variance[871..960]"
    const tStemGlow = onAt(b, 991, 60); // SEG 03: "two glowing stems[998..1060]"
    const tAnchor70 = onAt(b, 1162, 66); // SEG 04: "anchor the mean[1162..1240]"
    const tMean70Lbl = onAt(b, 1301, 54); // SEG 04: "just found seventy[1301..1338]"
    const tDistCue = onAt(b, 1427, 66); // SEG 05: "measure each stem's distance from seventy[1427..1545]"
    const tArm20 = onAt(b, 1836, 72); // SEG 06: "sits twenty units above seventy[1836..1925]"
    const tSq400 = onAt(b, 2090, 96); // SEG 07: "builds a glowing square of area four hundred[2090..2220]"
    const tArea400 = onAt(b, 2185, 54); // SEG 07: "area four hundred[2185..2238]"
    const tArm10 = onAt(b, 2456, 72); // SEG 08: "sitting ten units below seventy[2456..2535]"
    const tSq100 = onAt(b, 2677, 96); // SEG 09: "builds a smaller glowing square of area one hundred[2677..2825]"
    const tArea100 = onAt(b, 2798, 54); // SEG 09: "area one hundred[2798..2844]"
    const tWeightEq = onAt(b, 2954, 84); // SEG 10: "weighting both squared distances by section probabilities[2954..3150]"
    const tIgnoreRoom = onAt(b, 3335, 84); // SEG 11: "ignores individual student scores, strictly section averages[3335..3419 <= 3683]"

    safeText(g, 'Spread of the Section Means', 960, 56, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    if (tVarTitle > 0.005) {
      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}\\!\\left(\\mathbb{E}[X \\mid Y]\\right)}`, 960, 128, 40, 'formula', {
        a: clamp(tVarTitle * 1.4),
        write: tVarTitle,
        glow: 12,
      });
    }

    // ---- EXACT 15 px/score-unit COORDINATE SYSTEM (10 units = 150px, 20 units = 300px!) ----
    const ax = createAxes2D({
      x0: 440,
      x1: 1460,
      y0: 598,
      y1: 238,
      xRange: [40, 108],
      yRange: [0, 0.90],
    });
    const px60 = ax.px(60); // 740
    const px70 = ax.px(70); // 890 (dx10 = 150px exact!)
    const px90 = ax.px(90); // 1190 (dx20 = 300px exact!)
    const side10 = px70 - px60; // 150px exact
    const side20 = px90 - px70; // 300px exact

    // Score baseline & ticks (70 fades cleanly as emerald fulcrum arrives since mu = 70 sits at top!)
    g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.5, intro * 0.9, true, true);
    for (const tk of [50, 60, 70, 80, 90, 100]) {
      const tx = ax.px(tk);
      g.line([tx, ax.y0 - 5, tx, ax.y0 + 7], P.gloss, 1.8, intro * 0.85);
      const aTk = intro * 0.92 * (tk === 70 ? 1 - ease(tAnchor70) : 1);
      if (aTk > 0.005) {
        g.tex(`${tk}`, tx, ax.y0 + 28, 22, 'formula', {
          color: tk === 60 ? P.gold : tk === 90 ? P.cyan : tk === 70 ? P.green : P.gloss,
          a: aTk,
        });
      }
    }

    // ---- EXACT 300x300 CYAN SQUARE (Area = 400) OVER [70, 90] (ZERO g.rect()!) ----
    if (tSq400 > 0.005) {
      const u400 = ease(tSq400);
      const yTop20 = ax.y0 - side20 * u400; // sweeps smoothly 598 -> 298 (exact 300px!)
      drawQuadBand(g, px70, yTop20, px90, ax.y0, {
        fill: P.cyan,
        fill2: P.blue,
        fillAlpha: 0.22,
        a: tSq400,
        main: true,
      });
      g.path(
        [
          [px70, ax.y0],
          [px70, yTop20],
          [px90, yTop20],
          [px90, ax.y0],
        ],
        P.cyan,
        3.2,
        tSq400 * 0.94,
        true,
        false,
        12,
      );
      // Subtle 2x2 internal subdivision broken cleanly around center label "20^2 = 400" (ZERO line crossing digits!)
      const midX20 = (px70 + px90) * 0.5;
      const midY20 = ax.y0 - side10 * u400;
      const lblY = ax.y0 - side20 * 0.5;
      const gapY = 30 * ease(tArea400);
      const gapX = 96 * ease(tArea400);
      if (midY20 - gapY > yTop20 + 2) {
        g.line([midX20, yTop20, midX20, Math.min(ax.y0, lblY - gapY)], P.lightCyan, 1.3, tSq400 * 0.42, false, false, true);
      }
      if (lblY + gapY < ax.y0 - 2) {
        g.line([midX20, Math.max(yTop20, lblY + gapY), midX20, ax.y0], P.lightCyan, 1.3, tSq400 * 0.42, false, false, true);
      }
      g.line([px70, midY20, midX20 - gapX, midY20], P.lightCyan, 1.3, tSq400 * 0.42, false, false, true);
      g.line([midX20 + gapX, midY20, px90, midY20], P.lightCyan, 1.3, tSq400 * 0.42, false, false, true);

      if (tArea400 > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{20^2 = 400}`, midX20, lblY, 32, 'formula', {
          a: clamp(tArea400 * 1.4),
          write: tArea400,
          glow: 12,
        });
      }
    }

    // ---- EXACT 150x150 GOLD SQUARE (Area = 100) OVER [60, 70] (ZERO g.rect()!) ----
    if (tSq100 > 0.005) {
      const u100 = ease(tSq100);
      const yTop10 = ax.y0 - side10 * u100; // sweeps smoothly 598 -> 448 (exact 150px!)
      drawQuadBand(g, px60, yTop10, px70, ax.y0, {
        fill: P.gold,
        fill2: P.orange,
        fillAlpha: 0.24,
        a: tSq100,
        main: true,
      });
      g.path(
        [
          [px60, ax.y0],
          [px60, yTop10],
          [px70, yTop10],
          [px70, ax.y0],
        ],
        P.gold,
        3.2,
        tSq100 * 0.94,
        true,
        false,
        12,
      );
      if (tArea100 > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{10^2 = 100}`, (px60 + px70) * 0.5, ax.y0 - side10 * 0.5, 25, 'formula', {
          a: clamp(tArea100 * 1.4),
          write: tArea100,
          glow: 10,
        });
      }
    }

    // ---- TWO GLOWING PMF STEMS ON OUTER EDGES (60: height 2/3, 90: height 1/3) ----
    const gBoost = mix(10, 16, ease(tStemGlow));
    drawStem(g, ax, 60, 2 / 3, P.gold, {a: intro, st: 6.0, dotR: 8.8, glow: gBoost});
    drawStem(g, ax, 90, 1 / 3, P.cyan, {a: intro, st: 6.0, dotR: 8.8, glow: gBoost});
    if (tStemGlow > 0.005) {
      drawRing(g, px60, ax.py(2 / 3), 16, P.gold, {st: 2.0, a: tStemGlow * 0.78, glow: 8});
      drawRing(g, px90, ax.py(1 / 3), 16, P.cyan, {st: 2.0, a: tStemGlow * 0.78, glow: 8});
    }
    g.tex(`P = \\textcolor{${P.gold}}{\\frac{2}{3}}`, px60 - 72, ax.py(2 / 3), 24, 'formula', {
      color: P.white,
      a: intro,
      glow: 6,
    });
    g.tex(`P = \\textcolor{${P.cyan}}{\\frac{1}{3}}`, px90 + 72, ax.py(1 / 3), 24, 'formula', {
      color: P.white,
      a: intro,
      glow: 6,
    });

    // ---- ANCHORED MEAN FULCRUM AT 70 (SEG 04) ----
    if (tAnchor70 > 0.005) {
      const u70 = ease(tAnchor70);
      g.line([px70, mix(ax.y0, 260, u70), px70, ax.y0], P.green, 2.6, u70 * 0.85, false, false, true, 8);
      drawFulcrum(g, px70, ax.y0 + 2, {w: 30 * u70, h: 24 * u70, color: P.green, a: u70, glow: 12});
      if (tMean70Lbl > 0.005) {
        g.tex(`\\textcolor{${P.green}}{\\mu = 70}`, px70, 232, 26, 'formula', {
          a: clamp(tMean70Lbl * 1.4),
          write: tMean70Lbl,
          glow: 10,
        });
      }
    }

    // ---- DEVIATION ARMS (+20 right, -10 left) BELOW AXIS (SEG 05-08) ----
    if (tDistCue > 0.005 && tArm20 < 0.99) {
      const cueA = tDistCue * (1 - ease(tArm20));
      g.line([px70, ax.y0 + 54, mix(px70, px90, ease(tDistCue)), ax.y0 + 54], P.gloss, 2.2, cueA * 0.65, true);
      g.line([px70, ax.y0 + 54, mix(px70, px60, ease(tDistCue)), ax.y0 + 54], P.gloss, 2.2, cueA * 0.65, true);
    }

    if (tArm20 > 0.005) {
      drawBrace(g, px70 + 10, px90, ax.y0 + 48, {dir: 'down', depth: 16, color: P.cyan, st: 2.5, a: tArm20, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{+20}`, (px70 + px90) * 0.5, ax.y0 + 96, 26, 'formula', {
        a: clamp(tArm20 * 1.4),
        write: tArm20,
        glow: 10,
      });
    }
    if (tArm10 > 0.005) {
      drawBrace(g, px60, px70 - 10, ax.y0 + 48, {dir: 'down', depth: 16, color: P.gold, st: 2.5, a: tArm10, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{-10}`, (px60 + px70) * 0.5, ax.y0 + 96, 26, 'formula', {
        a: clamp(tArm10 * 1.4),
        write: tArm10,
        glow: 10,
      });
    }

    // ---- LEFT / RIGHT MARGIN INSIGHTS (ZERO COLLISION WITH SQUARES!) ----
    if (tDefVar > 0.005) {
      safeText(g, 'Variance Definition', 228, 250, 23, 'anchor', {color: P.gloss, a: tDefVar, weight: 700});
      g.tex(`\\operatorname{var}(W) = \\mathbb{E}[(W - \\mu)^2]`, 228, 304, 24, 'formula', {
        color: P.white,
        a: clamp(tDefVar * 1.4),
        write: tDefVar,
        glow: 6,
      });
    }

    if (tIgnoreRoom > 0.005) {
      safeText(g, 'Section Averages Only', 1660, 326, 24, 'anchor', {
        color: P.green,
        a: tIgnoreRoom,
        weight: 700,
      });
      safeText(g, 'Ignores Within-Room Spread', 1660, 366, 20, 'gloss', {
        color: P.gloss,
        a: tIgnoreRoom * 0.9,
      });
      // Faint ghosted student dots below right insight to visually show they are ignored here
      for (let i = 0; i < 6; i++) {
        const gx = 1575 + i * 34;
        const gy = 414 + ((i * 19) % 21) - 10;
        drawGlowDot(g, gx, gy, 4.2, P.axis, {a: tIgnoreRoom * 0.45, glow: 0, coreRatio: 0});
      }
      g.line([1560, 428, 1760, 398], P.coral, 2.0, tIgnoreRoom * 0.65, false, false, true);
    }

    // ---- LOWER FORMULA SETUP (SEG 10, NO ANSWER SPOILER — 200 RESERVED FOR s21!) ----
    if (tWeightEq > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} \\;=\\; \\textcolor{${P.cyan}}{\\tfrac{1}{3} \\cdot 400} \\;+\\; \\textcolor{${P.gold}}{\\tfrac{2}{3} \\cdot 100}`,
        960,
        782,
        36,
        'formula',
        {color: P.white, a: clamp(tWeightEq * 1.4), write: tWeightEq, glow: 12},
      );
    }
  },

  // =========================================================================
  // s21: Question Hold #2 — Computing var(E[X | Y]) for the Two Sections
  // kind=question | frames=3032 | speechFrames=3032 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3017 (<= speechFrames - 15) -> 0 moving px in 180f hold!
  // - (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
  // - Uniform P.gold option rings on (A) 100, (B) 200, (C) 225 (ZERO spoilers!)
  // =========================================================================
  s21_section_variance_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3017: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tAxes = onAt(bLock, 344, 60); // SEG 02: "Our random variable E[X | Y][344..465]"
    const tStem90 = onAt(bLock, 509, 60); // SEG 02: "ninety with probability one third[509..618]"
    const tStem60 = onAt(bLock, 666, 60); // SEG 03: "sixty with probability two thirds[666..775]"
    const tMean70 = onAt(bLock, 803, 54); // SEG 03: "centered at mean seventy[803..875]"
    const tFormula1 = onAt(bLock, 966, 66); // SEG 04: "weights (90 - 70)^2 by 1/3[966..1155]"
    const tFormula2 = onAt(bLock, 1162, 66); // SEG 05: "plus (60 - 70)^2 by 2/3[1162..1345]"
    const tUneven = onAt(bLock, 1489, 60); // SEG 06: "uneven weights one third and two thirds[1489..1598]"
    const tDenom3 = onAt(bLock, 1752, 60); // SEG 07: "single clean denominator of three[1752..1860]"
    const tSq400 = onAt(bLock, 1974, 54); // SEG 08: "Square twenty to get four hundred[1974..2028]"
    const tSq100 = onAt(bLock, 2064, 54); // SEG 08: "square ten to get one hundred[2064..2118]"
    const tCombine = onAt(bLock, 2144, 60); // SEG 08: "combine their weighted thirds[2144..2204]"
    const tTrapWarn = onAt(bLock, 2363, 66); // SEG 09: "unweighted average would be a classic error[2363..2545]"
    const tAskHdr = onAt(bLock, 2602, 60); // SEG 10: "What is the exact value of var(E[X | Y])[2602..2790]"
    const tOptA = onAt(bLock, 2856, 48); // SEG 10: "one hundred[2856]" -> settles 2904 <= 3017
    const tOptB = onAt(bLock, 2892, 48); // SEG 10: "two hundred[2892]" -> settles 2940 <= 3017
    const tOptC = onAt(bLock, 2966, 48); // SEG 10: "two hundred twenty five[2972]" -> settles 3014 <= 3017!

    const [hdrOut, askIn] = phaseSwap(tAskHdr);
    const [f1Out, f2In] = phaseSwap(tFormula2);

    // Top Header (y = 56, pure English <= 48 chars)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Pause and Compute  ·  Exact Arithmetic', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (askIn > 0.005) {
      safeText(g, 'What Is the Exact Value of This Variance?', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: askIn,
        weight: 700,
      });
    }

    // ---- LEFT STAGE (x = 130..790, y = 140..520): Exact Two-Stem PMF Reference ----
    if (tAxes > 0.005) {
      const ax = createAxes2D({
        x0: 195,
        x1: 755,
        y0: 448,
        y1: 204,
        xRange: [46, 104],
        yRange: [0, 0.85],
      });
      drawAxes2D(g, ax, {a: tAxes * 0.88, gridAlpha: 0, xTicks: [], yTicks: []});

      const y13 = ax.py(1 / 3);
      const y23 = ax.py(2 / 3);
      g.line([ax.x0 - 5, y13, ax.x0 + 5, y13], P.gloss, 1.6, tAxes * 0.82);
      g.line([ax.x0 - 5, y23, ax.x0 + 5, y23], P.gloss, 1.6, tAxes * 0.82);
      g.tex(`\\tfrac{1}{3}`, ax.x0 - 28, y13, 22, 'formula', {color: P.cyan, a: tAxes});
      g.tex(`\\tfrac{2}{3}`, ax.x0 - 28, y23, 22, 'formula', {color: P.gold, a: tAxes});

      for (const xv of [60, 70, 90]) {
        const sx = ax.px(xv);
        g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.6, tAxes * 0.82);
        g.tex(`${xv}`, sx, ax.y0 + 34, 22, 'formula', {
          color: xv === 90 ? P.cyan : xv === 60 ? P.gold : P.green,
          a: tAxes,
        });
      }

      g.tex(`\\text{PMF of }\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}`, 475, 152, 27, 'formula', {
        color: P.white,
        a: clamp(tAxes * 1.4),
        write: tAxes,
        glow: 8,
      });

      const wGlow = mix(10, 17, ease(tUneven));
      if (tStem90 > 0.005) {
        drawStem(g, ax, 90, 1 / 3, P.cyan, {a: tStem90, grow: ease(tStem90), st: 5.8, dotR: 8.2, glow: wGlow});
        g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{3}}`, ax.px(90), y13 - 46, 23, 'formula', {a: tStem90});
        if (tUneven > 0.005) {
          drawRing(g, ax.px(90), y13, 16, P.cyan, {st: 2.2, a: tUneven * 0.88, glow: 10});
        }
      }
      if (tStem60 > 0.005) {
        drawStem(g, ax, 60, 2 / 3, P.gold, {a: tStem60, grow: ease(tStem60), st: 5.8, dotR: 8.2, glow: wGlow});
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{2}{3}}`, ax.px(60), y23 - 46, 23, 'formula', {a: tStem60});
        if (tUneven > 0.005) {
          drawRing(g, ax.px(60), y23, 16, P.gold, {st: 2.2, a: tUneven * 0.88, glow: 10});
        }
      }
      if (tMean70 > 0.005) {
        const px70 = ax.px(70);
        g.line([px70, 234, px70, ax.y0], P.green, 2.0, tMean70 * 0.72, false, false, true);
        drawFulcrum(g, px70, ax.y0 + 1, {w: 18, h: 14, color: P.green, a: tMean70, glow: 10});
      }
      if (tUneven > 0.005) {
        g.tex(`\\text{Uneven Weights: }\\; \\textcolor{${P.cyan}}{\\tfrac{1}{3}} \\ne \\textcolor{${P.gold}}{\\tfrac{2}{3}}`, 475, 520, 24, 'formula', {
          color: P.gloss,
          a: clamp(tUneven * 1.4),
          write: tUneven,
        });
      }
    }

    // ---- RIGHT STAGE (x = 855..1845, y = 140..535): Step-by-Step Prompt Without Answer ----
    g.line([832, 136, 832, 536], P.axis, 1.3, intro * 0.45, false, false, true);
    const rx = 1335;

    if (tFormula1 > 0.005) {
      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}\\!\\left(\\mathbb{E}[X \\mid Y]\\right)}`, rx, 164, 34, 'formula', {
        a: clamp(tFormula1 * 1.4),
        write: tFormula1,
        glow: 10,
      });

      if (f1Out > 0.005) {
        g.tex(`= \\; \\textcolor{${P.cyan}}{\\frac{1}{3}(90 - 70)^2}`, rx, 246, 34, 'formula', {
          color: P.white,
          a: clamp(tFormula1 * 1.4) * f1Out,
          write: tFormula1,
          glow: 8,
        });
      }
      if (f2In > 0.005) {
        g.tex(
          `= \\; \\textcolor{${P.cyan}}{\\frac{1}{3}(90 - 70)^2} \\;+\\; \\textcolor{${P.gold}}{\\frac{2}{3}(60 - 70)^2}`,
          rx,
          246,
          34,
          'formula',
          {color: P.white, a: f2In, glow: 10},
        );
      }
    }

    if (tDenom3 > 0.005) {
      safeText(g, 'Shared Clean Denominator: 3', rx, 314, 22, 'gloss', {
        color: P.lightCyan,
        a: tDenom3 * 0.92,
        weight: 700,
      });
    }

    if (tSq400 > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{20^2 = 400}`, 1140, 368, 28, 'formula', {
        a: clamp(tSq400 * 1.4),
        write: tSq400,
        glow: 8,
      });
    }
    if (tSq100 > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{(-10)^2 = 100}`, 1525, 368, 28, 'formula', {
        a: clamp(tSq100 * 1.4),
        write: tSq100,
        glow: 8,
      });
    }

    if (tCombine > 0.005) {
      g.tex(
        `= \\; \\textcolor{${P.cyan}}{\\frac{1}{3}(400)} \\;+\\; \\textcolor{${P.gold}}{\\frac{2}{3}(100)} \\;=\\; \\textcolor{${P.gold}}{?}`,
        rx,
        444,
        36,
        'formula',
        {color: P.white, a: clamp(tCombine * 1.4), write: tCombine, glow: 12},
      );
    }

    if (tTrapWarn > 0.005) {
      drawCross(g, 1106, 514, 11, P.coral, {st: 2.6, a: tTrapWarn * 0.9, glow: 6});
      safeText(g, 'Avoid Unweighted Average of 400 and 100', 1365, 514, 21, 'gloss', {
        color: P.coral,
        a: tTrapWarn * 0.92,
        weight: 700,
      });
    }

    // ---- THREE COMPLETELY NEUTRAL OPTIONS WITH UNIFORM P.gold OPTION RINGS (y = 582..710 << 760!) ----
    // Clears timer zone (860..1060, 760..895) by > 40px AND subtitle zone (y = 885..1080) completely!
    const anyOpt = Math.max(tOptA, tOptB, tOptC);
    if (anyOpt > 0.005) {
      g.line([240, 560, 1680, 560], P.axis, 1.3, anyOpt * 0.48, false, false, true);
    }

    const drawNeutralGoldOption = (cx: number, tag: string, valLatex: string, tOpt: number) => {
      if (tOpt <= 0.005) return;
      const cy = 666;
      const r = 44;
      safeText(g, tag, cx, 598, 21, 'gloss', {color: P.gold, a: tOpt * 0.92, weight: 700});
      drawRing(g, cx, cy, r, P.gold, {st: 2.8, a: tOpt * 0.95, glow: 10, segs: 48});
      g.tex(valLatex, cx, cy, 34, 'formula', {color: P.white, a: tOpt, glow: 6});
    };

    drawNeutralGoldOption(540, '(A)', '100', tOptA);
    drawNeutralGoldOption(960, '(B)', '200', tOptB);
    drawNeutralGoldOption(1380, '(C)', '225', tOptC);
  },

  // =========================================================================
  // s22: Within-Section Spread & Tsitsiklis's Call-It-Z Rule
  // frames=3904, speechFrames=3865, holdFrames=0, maxAnimFinish<=3850
  // =========================================================================
  s22_cond_var_rv_call_it_z: (g, b) => {
    const intro = b.intro(0.45);
    const tEq600 = onAt(b, 131, 60); // SEG 01: "equals six hundred thirds[131..210]"
    const tLock200 = onAt(b, 284, 72); // SEG 01: "locking var(E[X | Y]) at two hundred[284..450]"
    const tPhase2 = onAt(b, 515, 66); // SEG 02: "Now bring in within section spreads[515..725]"
    const tSec1Curve = onAt(b, 821, 78); // SEG 03: "Section One's scores cluster tightly around ninety[821..990]"
    const tVar10 = onAt(b, 1002, 66); // SEG 03: "with variance ten[1002..1080]"
    const tSec2Curve = onAt(b, 1139, 78); // SEG 04: "Section Two's scores spread slightly wider around sixty[1139..1330]"
    const tVar20 = onAt(b, 1342, 66); // SEG 04: "with variance twenty[1342..1418]"
    const tIndivRand = onAt(b, 1579, 72); // SEG 05: "individual student stays random... variance ten or twenty[1579..1865]"
    const tUnfreeze = onAt(b, 1936, 72); // SEG 06: "Unfreeze capital Y again[1936..2020]"
    const tVarRvHdr = onAt(b, 2078, 72); // SEG 06: "var of X given Y is a random variable[2078..2220]"
    const tStem10 = onAt(b, 2275, 72); // SEG 06: "taking ten with probability one third[2275..2370]"
    const tStem20 = onAt(b, 2420, 72); // SEG 06: "twenty with probability two thirds[2420..2515]"
    const tAdvice = onAt(b, 2860, 72); // SEG 08: "intimidated ... string of seven or eight symbols[2860..3130]"
    const tRenameZ = onAt(b, 3306, 90); // SEG 09: "rename var of X given Y as one calm letter Z[3306..3485]"
    const tZDist = onAt(b, 3581, 84); // SEG 10: "Z takes ten w.p. 1/3 and twenty w.p. 2/3[3581..3665 <= 3850]"

    const [p1Out, p2In] = phaseSwap(tPhase2);

    // ---- PHASE 1 (f = 0..548): Crisp Resolution of Q2 (= 200) ----
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;
      safeText(g, 'Exact Answer Verified', 960, 62, 34, 'anchor', {
        color: P.green,
        a: a1,
        weight: 700,
      });

      const [r1Out, r2In] = phaseSwap(tEq600);
      if (r1Out > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\frac{400}{3}} \\;+\\; \\textcolor{${P.gold}}{\\frac{200}{3}}`,
          960,
          310,
          50,
          'formula',
          {color: P.white, a: a1 * r1Out, glow: 10},
        );
      }
      if (r2In > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\frac{400}{3}} \\;+\\; \\textcolor{${P.gold}}{\\frac{200}{3}} \\;=\\; \\frac{600}{3} \\;=\\; \\textcolor{${P.green}}{200}`,
          960,
          310,
          50,
          'formula',
          {color: P.white, a: a1 * r2In, glow: 14},
        );
      }

      if (tLock200 > 0.005) {
        drawCheckMark(g, 688, 494, 24, P.green, {st: 3.4, a: a1 * tLock200, glow: 14});
        g.tex(
          `\\textcolor{${P.green}}{\\operatorname{var}\\!\\left(\\mathbb{E}[X \\mid Y]\\right) \\;=\\; 200}`,
          980,
          494,
          48,
          'formula',
          {a: a1 * clamp(tLock200 * 1.4), write: tLock200, glow: 16},
        );
      }
    }

    // ---- PHASE 2 (f = 550..3904): Within-Section Variance & Call-It-Z Rule ----
    if (p2In > 0.005) {
      const a2 = p2In;
      safeText(g, 'Within-Section Conditional Variance', 960, 56, 34, 'anchor', {
        color: P.purple,
        a: a2,
        weight: 700,
      });

      // Compact tucked badge confirming term #2 is already locked at 200
      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y]) = 200}`, 1630, 114, 24, 'formula', {
        a: a2 * 0.85,
        glow: 6,
      });

      // ---- LEFT STAGE (x = 95..925): Exact Within-Section Gaussian Spreads (var = 10 vs var = 20) ----
      const axS = createAxes2D({
        x0: 130,
        x1: 900,
        y0: 446,
        y1: 186,
        xRange: [38, 108],
        yRange: [0, 0.16],
      });
      g.line([axS.x0, axS.y0, axS.x1 + 18, axS.y0], P.gloss, 2.2, a2 * 0.88, true, true);
      for (const tk of [50, 60, 70, 80, 90, 100]) {
        const sx = axS.px(tk);
        g.line([sx, axS.y0 - 5, sx, axS.y0 + 6], P.gloss, 1.6, a2 * 0.8);
        g.tex(`${tk}`, sx, axS.y0 + 26, 20, 'formula', {color: P.gloss, a: a2 * 0.88});
      }

      const sig1 = Math.sqrt(10); // ~3.162 (tight peak = 0.126)
      const sig2 = Math.sqrt(20); // ~4.472 (wider peak = 0.089, exact sqrt(2) ratio!)
      const pdf1 = (xv: number) => normalPdf(xv, 90, sig1);
      const pdf2 = (xv: number) => normalPdf(xv, 60, sig2);

      // Section 1 tight cyan bell around 90 (variance = 10)
      if (tSec1Curve > 0.005) {
        drawAreaUnder(g, axS, pdf1, 76, 104, P.cyan, {fillAlpha: 0.22, a: a2 * tSec1Curve, steps: 56});
        drawCurve2D(g, axS, pdf1, {
          color: P.cyan,
          st: 3.8,
          a: a2 * tSec1Curve,
          t: tSec1Curve,
          xMin: 76,
          xMax: 104,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.cyan}}{Y = 1}`, axS.px(90), 172, 25, 'formula', {a: a2 * tSec1Curve, glow: 8});
      }
      if (tVar10 > 0.005) {
        const calY1 = axS.py(pdf1(90 + sig1) * 0.56);
        drawAreaUnder(g, axS, pdf1, 90 - sig1, 90 + sig1, P.purple, {fillAlpha: 0.26, a: a2 * tVar10, steps: 32});
        drawCaliper(g, axS.px(90 - sig1), axS.px(90 + sig1), calY1, P.purple, {
          jawH: 13,
          a: a2 * tVar10,
          t: tVar10,
          st: 2.8,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 1) = 10}`, axS.px(88), 524, 24, 'formula', {
          a: a2 * clamp(tVar10 * 1.4),
          write: tVar10,
          glow: 8,
        });
      }

      // Section 2 wider gold bell around 60 (variance = 20)
      if (tSec2Curve > 0.005) {
        drawAreaUnder(g, axS, pdf2, 41, 79, P.gold, {fillAlpha: 0.20, a: a2 * tSec2Curve, steps: 56});
        drawCurve2D(g, axS, pdf2, {
          color: P.gold,
          st: 3.8,
          a: a2 * tSec2Curve,
          t: tSec2Curve,
          xMin: 41,
          xMax: 79,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.gold}}{Y = 2}`, axS.px(60), 232, 25, 'formula', {a: a2 * tSec2Curve, glow: 8});
      }
      if (tVar20 > 0.005) {
        const calY2 = axS.py(pdf2(60 + sig2) * 0.56);
        drawAreaUnder(g, axS, pdf2, 60 - sig2, 60 + sig2, P.purple, {fillAlpha: 0.26, a: a2 * tVar20, steps: 32});
        drawCaliper(g, axS.px(60 - sig2), axS.px(60 + sig2), calY2, P.purple, {
          jawH: 13,
          a: a2 * tVar20,
          t: tVar20,
          st: 2.8,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 2) = 20}`, axS.px(56), 524, 24, 'formula', {
          a: a2 * clamp(tVar20 * 1.4),
          write: tVar20,
          glow: 8,
        });
      }

      if (tIndivRand > 0.005) {
        // Subtle random student dots shimmering cleanly beneath each curve (zero jitter!)
        const sample1 = [86.8, 88.6, 90.3, 91.9, 93.4];
        sample1.forEach(sxv => drawGlowDot(g, axS.px(sxv), axS.y0 - 8, 4.0, P.cyan, {a: a2 * tIndivRand * 0.85, glow: 6}));
        const sample2 = [53.2, 56.4, 59.1, 61.8, 64.6, 67.2];
        sample2.forEach(sxv => drawGlowDot(g, axS.px(sxv), axS.y0 - 8, 4.0, P.gold, {a: a2 * tIndivRand * 0.85, glow: 6}));
        safeText(g, 'Inside Each Room  ·  Scores Stay Random', 515, 586, 21, 'gloss', {
          color: P.gloss,
          a: a2 * tIndivRand * 0.9,
        });
      }

      // ---- LOWER-LEFT TSITSIKLIS "CALL IT Z" RENAME STAGE (SEG 08-09, y = 640..836) ----
      if (tAdvice > 0.005) {
        g.line([135, 636, 905, 636], P.axis, 1.2, a2 * tAdvice * 0.5, false, false, true);
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}`, 335, 720, 40, 'formula', {
          a: a2 * clamp(tAdvice * 1.4),
          write: tAdvice,
          glow: 10,
        });
        drawBrace(g, 196, 474, 756, {dir: 'down', depth: 15, color: P.gloss, st: 2.0, a: a2 * tAdvice * 0.85, glow: 4});
        safeText(g, 'Long Symbol String', 335, 804, 21, 'gloss', {color: P.gloss, a: a2 * tAdvice * 0.9});
      }

      if (tRenameZ > 0.005) {
        drawCalloutArc(g, [500, 718], [670, 718], {
          bend: -0.26,
          color: P.purple,
          st: 3.2,
          a: a2 * tRenameZ,
          t: tRenameZ,
          arrow: true,
          glow: 12,
        });
        safeText(g, 'Call It', 585, 666, 22, 'anchor', {color: P.purple, a: a2 * tRenameZ, weight: 700});
        drawRing(g, 748, 720, 44 * ease(tRenameZ), P.purple, {st: 2.8, a: a2 * tRenameZ * 0.9, glow: 14});
        g.tex(`\\textcolor{${P.purple}}{Z}`, 748, 720, 52, 'formula', {
          a: a2 * clamp(tRenameZ * 1.4),
          write: tRenameZ,
          glow: 16,
        });
        safeText(g, 'One Calm Letter', 748, 804, 22, 'anchor', {color: P.purple, a: a2 * tRenameZ, weight: 700});
      }

      // ---- RIGHT STAGE (x = 1005..1845): Unfrozen Random Variable PMF of var(X | Y) = Z ----
      if (tUnfreeze > 0.005) {
        g.line([968, 134, 968, 830], P.axis, 1.4, a2 * tUnfreeze * 0.5, false, false, true);

        const axZ = createAxes2D({
          x0: 1125,
          x1: 1755,
          y0: 604,
          y1: 274,
          xRange: [4, 26],
          yRange: [0, 0.85],
        });
        drawAxes2D(g, axZ, {a: a2 * tUnfreeze * 0.9, gridAlpha: 0, xTicks: [], yTicks: []});

        const y13 = axZ.py(1 / 3);
        const y23 = axZ.py(2 / 3);
        g.line([axZ.x0 - 6, y13, axZ.x0 + 5, y13], P.gloss, 1.8, a2 * tUnfreeze * 0.85);
        g.line([axZ.x0 - 6, y23, axZ.x0 + 5, y23], P.gloss, 1.8, a2 * tUnfreeze * 0.85);
        g.tex(`\\frac{1}{3}`, axZ.x0 - 34, y13, 24, 'formula', {color: P.cyan, a: a2 * tUnfreeze});
        g.tex(`\\frac{2}{3}`, axZ.x0 - 34, y23, 24, 'formula', {color: P.gold, a: a2 * tUnfreeze});

        for (const zv of [10, 20]) {
          const sx = axZ.px(zv);
          g.line([sx, axZ.y0 - 5, sx, axZ.y0 + 7], P.gloss, 1.8, a2 * tUnfreeze * 0.85);
          g.tex(`${zv}`, sx, axZ.y0 + 30, 24, 'formula', {color: P.purple, a: a2 * tUnfreeze});
        }

        // PMF Header phase-swaps cleanly from "var(X | Y)" -> "Z = var(X | Y)" on rename!
        const [hdrVarOut, hdrZIn] = phaseSwap(tRenameZ);
        if (tVarRvHdr > 0.005 && hdrVarOut > 0.005) {
          g.tex(`\\text{PMF of }\\; \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}`, 1440, 214, 32, 'formula', {
            color: P.white,
            a: a2 * clamp(tVarRvHdr * 1.4) * hdrVarOut,
            write: tVarRvHdr,
            glow: 10,
          });
        }
        if (hdrZIn > 0.005) {
          g.tex(`\\text{PMF of }\\; \\textcolor{${P.purple}}{Z} = \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}`, 1440, 214, 32, 'formula', {
            color: P.white,
            a: a2 * hdrZIn,
            glow: 12,
          });
        }

        // Exact 1:2 height stems: 10 (height 1/3, cyan cap ring) & 20 (height 2/3, gold cap ring)
        if (tStem10 > 0.005) {
          const sx10 = axZ.px(10);
          g.line([axZ.x0, y13, sx10, y13], P.purple, 1.4, a2 * tStem10 * 0.4, false, false, true);
          drawStem(g, axZ, 10, 1 / 3, P.purple, {
            a: a2 * tStem10,
            grow: ease(tStem10),
            st: 6.2,
            dotR: 9.0,
            glow: mix(12, 18, ease(tZDist)),
            ringColor: P.cyan,
          });
          g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{3}}`, sx10, y13 - 56, 26, 'formula', {a: a2 * tStem10, glow: 8});
        }
        if (tStem20 > 0.005) {
          const sx20 = axZ.px(20);
          g.line([axZ.x0, y23, sx20, y23], P.purple, 1.4, a2 * tStem20 * 0.4, false, false, true);
          drawStem(g, axZ, 20, 2 / 3, P.purple, {
            a: a2 * tStem20,
            grow: ease(tStem20),
            st: 6.2,
            dotR: 9.0,
            glow: mix(12, 18, ease(tZDist)),
            ringColor: P.gold,
          });
          g.tex(`\\textcolor{${P.gold}}{\\frac{2}{3}}`, sx20, y23 - 56, 26, 'formula', {a: a2 * tStem20, glow: 8});
        }

        // Final crisp P(Z = 10) & P(Z = 20) summary using uniform P(...)
        if (tZDist > 0.005) {
          g.tex(
            `P(\\textcolor{${P.purple}}{Z} = 10) = \\textcolor{${P.cyan}}{\\frac{1}{3}}, \\qquad P(\\textcolor{${P.purple}}{Z} = 20) = \\textcolor{${P.gold}}{\\frac{2}{3}}`,
            1440,
            728,
            30,
            'formula',
            {color: P.white, a: a2 * clamp(tZDist * 1.4), write: tZDist, glow: 10},
          );
          safeText(g, 'Ordinary Two-Valued Random Variable', 1440, 804, 22, 'gloss', {
            color: P.purple,
            a: a2 * tZDist * 0.92,
            weight: 700,
          });
        }
      }
    }
  },

  // =========================================================================
  // s23: Assembling Total Quiz Variance — 50/3 Plus 200 = 650/3
  // frames=3675, speechFrames=3636, holdFrames=0, maxAnimFinish<=3621
  // Exact 1 : 12 proportional horizontal variance bar (7.7% vs 92.3%)!
  // =========================================================================
  s23_total_quiz_variance_assembly: (g, b) => {
    const intro = b.intro(0.5);
    const tEzFormula = onAt(b, 383, 66); // SEG 02: "Multiply ten by 1/3 add twenty times 2/3[383..605]"
    const tEzThirds = onAt(b, 629, 54); // SEG 03: "Ten thirds plus forty thirds[629..715]"
    const tEz50 = onAt(b, 725, 60); // SEG 03: "yields fifty thirds[725..790]"
    const tEzApprox = onAt(b, 810, 54); // SEG 03: "roughly sixteen point six seven[810..878]"
    const tLtvCheck = onAt(b, 1020, 66); // SEG 04: "Law of Total Variance[1054..1105]"
    const tSlotWithin = onAt(b, 1355, 66); // SEG 05: "E[var(X | Y)] equals fifty thirds[1355..1460]"
    const tSlotBetween = onAt(b, 1706, 66); // SEG 06: "var(E[X | Y]) equals two hundred[1706..1775]"
    const tSum650 = onAt(b, 1958, 66); // SEG 07: "total quiz variance at six hundred fifty thirds[1958..2040]"
    const tSumApprox = onAt(b, 2080, 60); // SEG 07: "roughly two hundred sixteen point six seven[2080..2178]"

    // Clean phaseSwap into Monumental Proportional Variance Bar (SEG 08-11)
    const tBarPhase = onAt(b, 2258, 66); // SEG 08: "Inspect the proportional variance bar spanning the screen[2258..2405]"
    const [p1Out, p2In] = phaseSwap(tBarPhase);
    const tWithinBar = onAt(b, 2455, 72); // SEG 09: "violet within section bar of 16.67[2455..2595]"
    const tBetweenBar = onAt(b, 2668, 96); // SEG 09: "dwarfed twelve to one by emerald between section bar of 200[2668..2870]"
    const tPct92 = onAt(b, 3020, 72); // SEG 10: "miss over ninety two percent of class's true variability[3020..3165]"
    const tRooms30 = onAt(b, 3406, 84); // SEG 11: "separating the rooms by thirty points creates massive overall spread[3406..3490 <= 3621]"

    safeText(g, 'Total Quiz Variance  ·  Assembling Both Terms', 960, 56, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- PHASE 1 (f = 0..2290): Computing E[Z] = 50/3 & Assembling 50/3 + 200 = 650/3 ----
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      // Upper-Left: Friendly Z PMF with violet fulcrum landing at exact 50/3 = 16.67
      const axZ = createAxes2D({
        x0: 185,
        x1: 685,
        y0: 366,
        y1: 158,
        xRange: [4, 26],
        yRange: [0, 0.85],
      });
      drawAxes2D(g, axZ, {a: a1 * 0.88, gridAlpha: 0, xTicks: [], yTicks: []});
      const y13 = axZ.py(1 / 3);
      const y23 = axZ.py(2 / 3);
      g.tex(`\\tfrac{1}{3}`, axZ.x0 - 28, y13, 21, 'formula', {color: P.cyan, a: a1});
      g.tex(`\\tfrac{2}{3}`, axZ.x0 - 28, y23, 21, 'formula', {color: P.gold, a: a1});
      g.tex(`10`, axZ.px(10), axZ.y0 + 26, 22, 'formula', {color: P.purple, a: a1});
      g.tex(`20`, axZ.px(20), axZ.y0 + 26, 22, 'formula', {color: P.purple, a: a1});
      drawStem(g, axZ, 10, 1 / 3, P.purple, {a: a1, st: 5.5, dotR: 7.5, glow: 10, ringColor: P.cyan});
      drawStem(g, axZ, 20, 2 / 3, P.purple, {a: a1, st: 5.5, dotR: 7.5, glow: 10, ringColor: P.gold});
      g.tex(`\\textcolor{${P.purple}}{Z} = \\operatorname{var}(X \\mid Y)`, 435, 134, 25, 'formula', {
        color: P.white,
        a: a1,
        glow: 8,
      });

      if (tEz50 > 0.005) {
        const pxMeanZ = axZ.px(50 / 3); // exact 16.667!
        g.line([pxMeanZ, 198, pxMeanZ, axZ.y0], P.purple, 2.2, a1 * tEz50 * 0.78, false, false, true);
        drawFulcrum(g, pxMeanZ, axZ.y0 + 1, {w: 24, h: 20, color: P.purple, a: a1 * tEz50, glow: 12});
        if (tEzApprox > 0.005) {
          g.tex(`\\textcolor{${P.purple}}{\\approx 16.67}`, pxMeanZ, axZ.y0 + 44, 21, 'formula', {
            a: a1 * tEzApprox,
            glow: 8,
          });
        }
      }

      // Upper-Right: Step-by-Step E[Z] Computation (strictly word-locked, 0 spoilers!)
      if (tEzFormula > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{\\mathbb{E}[Z]} \\;=\\; \\textcolor{${P.cyan}}{\\tfrac{1}{3}(10)} \\;+\\; \\textcolor{${P.gold}}{\\tfrac{2}{3}(20)}`,
          1280,
          184,
          36,
          'formula',
          {color: P.white, a: a1 * clamp(tEzFormula * 1.4), write: tEzFormula, glow: 10},
        );
      }

      const [zMidOut, z50In] = phaseSwap(tEz50);
      if (tEzThirds > 0.005 && zMidOut > 0.005) {
        g.tex(
          `=\\; \\frac{10}{3} \\;+\\; \\frac{40}{3}`,
          1280,
          292,
          38,
          'formula',
          {color: P.white, a: a1 * clamp(tEzThirds * 1.4) * zMidOut, write: tEzThirds, glow: 8},
        );
      }
      if (z50In > 0.005) {
        const [noApOut, apIn] = phaseSwap(tEzApprox);
        if (noApOut > 0.005) {
          g.tex(
            `=\\; \\frac{10}{3} \\;+\\; \\frac{40}{3} \\;=\\; \\textcolor{${P.purple}}{\\frac{50}{3}}`,
            1280,
            292,
            38,
            'formula',
            {color: P.white, a: a1 * z50In * noApOut, glow: 12},
          );
        }
        if (apIn > 0.005) {
          g.tex(
            `=\\; \\frac{10}{3} \\;+\\; \\frac{40}{3} \\;=\\; \\textcolor{${P.purple}}{\\frac{50}{3}} \\;\\approx\\; \\textcolor{${P.purple}}{16.67}`,
            1280,
            292,
            38,
            'formula',
            {color: P.white, a: a1 * apIn, glow: 14},
          );
        }
      }

      // Lower Stage: Law of Total Variance Assembly (y = 445..820)
      if (tLtvCheck > 0.005) {
        g.line([150, 444, 1770, 444], P.axis, 1.3, a1 * tLtvCheck * 0.5, false, false, true);
        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}\\!\\left(\\mathbb{E}[X \\mid Y]\\right)}`,
          960,
          524,
          40,
          'formula',
          {color: P.white, a: a1 * clamp(tLtvCheck * 1.4), write: tLtvCheck, glow: 12},
        );
      }

      // Individual slot confirmations -> clean phaseSwap into exact grand total 650/3 ≈ 216.67
      const [slotsOut, sumIn] = phaseSwap(tSum650);
      if (slotsOut > 0.005) {
        if (tSlotWithin > 0.005) {
          drawCalloutArc(g, [915, 566], [855, 634], {
            bend: 0.16,
            color: P.purple,
            st: 2.6,
            a: a1 * tSlotWithin * slotsOut,
            t: tSlotWithin,
            arrow: true,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.purple}}{\\frac{50}{3}}`, 845, 694, 44, 'formula', {
            a: a1 * clamp(tSlotWithin * 1.4) * slotsOut,
            write: tSlotWithin,
            glow: 12,
          });
        }
        if (tSlotBetween > 0.005) {
          drawCalloutArc(g, [1265, 566], [1225, 634], {
            bend: -0.16,
            color: P.green,
            st: 2.6,
            a: a1 * tSlotBetween * slotsOut,
            t: tSlotBetween,
            arrow: true,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.green}}{200}`, 1215, 694, 44, 'formula', {
            a: a1 * clamp(tSlotBetween * 1.4) * slotsOut,
            write: tSlotBetween,
            glow: 12,
          });
        }
      }

      if (sumIn > 0.005) {
        const [exactOnlyOut, withApproxIn] = phaseSwap(tSumApprox);
        if (exactOnlyOut > 0.005) {
          g.tex(
            `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\frac{50}{3}} \\;+\\; \\textcolor{${P.green}}{200} \\;=\\; \\textcolor{${P.gold}}{\\frac{650}{3}}`,
            960,
            688,
            46,
            'formula',
            {color: P.white, a: a1 * sumIn * exactOnlyOut, glow: 14},
          );
        }
        if (withApproxIn > 0.005) {
          g.tex(
            `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\frac{50}{3}} \\;+\\; \\textcolor{${P.green}}{200} \\;=\\; \\textcolor{${P.gold}}{\\frac{650}{3}} \\;\\approx\\; \\textcolor{${P.gold}}{216.67}`,
            960,
            688,
            44,
            'formula',
            {color: P.white, a: a1 * withApproxIn, glow: 16},
          );
        }
      }
    }

    // ---- PHASE 2 (f = 2292..3675): Monumental 12 : 1 Proportional Horizontal Variance Bar ----
    if (p2In > 0.005) {
      const a2 = p2In;

      // Grand Total Identity anchored cleanly at top (y = 148)
      g.tex(
        `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\frac{50}{3}} \\;+\\; \\textcolor{${P.green}}{200} \\;=\\; \\textcolor{${P.gold}}{\\frac{650}{3}} \\;\\approx\\; \\textcolor{${P.gold}}{216.67}`,
        960,
        148,
        38,
        'formula',
        {color: P.white, a: a2, glow: 12},
      );

      // Exact 1660px screen-spanning bar: 1/13 = 127.69px (violet 50/3) + 12/13 = 1532.31px (emerald 200)!
      const bx0 = 130;
      const bx1 = 1790;
      const totalW = bx1 - bx0; // 1660px exact
      const wWithin = totalW / 13; // 127.692px exact (50/3 out of 650/3)
      const bxSplit = bx0 + wWithin; // 257.692
      const barTop = 368;
      const barBot = 466;
      const barMidY = (barTop + barBot) * 0.5;

      // Top full-span total variance brace
      drawBrace(g, bx0, bx1, barTop - 22, {dir: 'up', depth: 20, color: P.gold, st: 2.4, a: a2 * 0.9, glow: 8});
      g.tex(`\\text{Total Variance} = \\textcolor{${P.gold}}{\\frac{650}{3}} \\approx \\textcolor{${P.gold}}{216.67}`, 960, barTop - 74, 28, 'formula', {
        color: P.white,
        a: a2,
        glow: 8,
      });

      // Faint total baseline rail before bars sweep in
      g.line([bx0, barBot + 2, bx1, barBot + 2], P.axis, 1.6, a2 * 0.55);

      // Violet Within-Section Bar (exact 1/13 of width = 127.69px, ZERO g.rect()!)
      if (tWithinBar > 0.005) {
        const curX = mix(bx0, bxSplit, ease(tWithinBar));
        drawQuadBand(g, bx0, barTop, curX, barBot, {
          fill: P.purple,
          fill2: P.magenta,
          fillAlpha: 0.46,
          a: a2 * tWithinBar,
          main: true,
        });
        g.path(
          [
            [bx0, barBot],
            [bx0, barTop],
            [curX, barTop],
            [curX, barBot],
            [bx0, barBot],
          ],
          P.purple,
          3.2,
          a2 * tWithinBar,
          true,
          false,
          12,
        );
        g.tex(`\\textcolor{${P.white}}{16.67}`, (bx0 + bxSplit) * 0.5, barMidY, 24, 'formula', {
          a: a2 * tWithinBar,
          glow: 8,
        });
        drawBrace(g, bx0, bxSplit, barBot + 18, {dir: 'down', depth: 16, color: P.purple, st: 2.2, a: a2 * tWithinBar, glow: 8});
        safeText(g, 'Within', (bx0 + bxSplit) * 0.5, barBot + 62, 21, 'anchor', {
          color: P.purple,
          a: a2 * tWithinBar,
          weight: 700,
        });
      }

      // Emerald Between-Section Bar (exact 12/13 of width = 1532.31px, with 12 internal 16.67-unit ticks!)
      if (tBetweenBar > 0.005) {
        const curE = mix(bxSplit, bx1, ease(tBetweenBar));
        drawQuadBand(g, bxSplit, barTop, curE, barBot, {
          fill: P.green,
          fill2: P.cyan,
          fillAlpha: 0.36,
          a: a2 * tBetweenBar,
          main: true,
        });
        g.path(
          [
            [bxSplit, barBot],
            [bxSplit, barTop],
            [curE, barTop],
            [curE, barBot],
            [bxSplit, barBot],
          ],
          P.green,
          3.2,
          a2 * tBetweenBar,
          true,
          false,
          14,
        );

        // 11 subtle internal dividers visibly counting 12 equal copies of the violet bar inside 200!
        for (let k = 1; k < 12; k++) {
          const tx = bxSplit + k * wWithin;
          if (tx < curE - 4) {
            g.line([tx, barTop + 8, tx, barBot - 8], P.lightCyan, 1.2, a2 * tBetweenBar * 0.34, false, false, true);
          }
        }

        const midE = (bxSplit + bx1) * 0.5;
        g.tex(
          `\\text{Between-Section Variance} \\;=\\; \\textcolor{${P.white}}{200} \\quad (\\textcolor{${P.gold}}{12\\times\\text{ Larger}})`,
          midE,
          barMidY,
          30,
          'formula',
          {color: P.white, a: a2 * clamp(tBetweenBar * 1.4), write: tBetweenBar, glow: 12},
        );
        drawBrace(g, bxSplit + 6, bx1, barBot + 18, {dir: 'down', depth: 16, color: P.green, st: 2.2, a: a2 * tBetweenBar, glow: 8});
        safeText(g, 'Between-Section Spread', midE, barBot + 62, 23, 'anchor', {
          color: P.green,
          a: a2 * tBetweenBar,
          weight: 700,
        });
      }

      // 92.3% vs 7.7% Share Callout (SEG 10, y = 612)
      if (tPct92 > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{7.7\\%\\;\\text{Within}} \\qquad\\text{vs.}\\qquad \\textcolor{${P.green}}{92.3\\%\\;\\text{Between}}`,
          960,
          618,
          36,
          'formula',
          {color: P.white, a: a2 * clamp(tPct92 * 1.4), write: tPct92, glow: 12},
        );
        safeText(g, 'Dropping Term 2 Misses Over 92% of Variance', 960, 672, 22, 'gloss', {
          color: P.coral,
          a: a2 * tPct92 * 0.94,
          weight: 700,
        });
      }

      // Physical Punchline Strip: Tight Rooms Separated by 30 Points (SEG 11, y = 735..830 << 885!)
      if (tRooms30 > 0.005) {
        const axMini = createAxes2D({
          x0: 420,
          x1: 1500,
          y0: 814,
          y1: 734,
          xRange: [44, 106],
          yRange: [0, 0.16],
        });
        g.line([axMini.x0, axMini.y0, axMini.x1 + 14, axMini.y0], P.gloss, 2.0, a2 * tRooms30 * 0.85, true, false);
        const f1 = (x: number) => normalPdf(x, 90, Math.sqrt(10));
        const f2 = (x: number) => normalPdf(x, 60, Math.sqrt(20));
        drawAreaUnder(g, axMini, f2, 46, 74, P.gold, {fillAlpha: 0.28, a: a2 * tRooms30, steps: 36, lineColor: P.gold, st: 2.6});
        drawAreaUnder(g, axMini, f1, 79, 101, P.cyan, {fillAlpha: 0.28, a: a2 * tRooms30, steps: 36, lineColor: P.cyan, st: 2.6});

        const x60 = axMini.px(60);
        const x90 = axMini.px(90);
        const gapY = 746;
        g.line([x60, gapY, x90, gapY], P.green, 3.0, a2 * tRooms30, false, true, false, 12);
        g.line([x60, gapY - 7, x60, gapY + 7], P.green, 2.4, a2 * tRooms30);
        g.line([x90, gapY - 7, x90, gapY + 7], P.green, 2.4, a2 * tRooms30);
        drawGlowDot(g, x60, axMini.y0, 5.2, P.gold, {a: a2 * tRooms30, glow: 8});
        drawGlowDot(g, x90, axMini.y0, 5.2, P.cyan, {a: a2 * tRooms30, glow: 8});
        g.tex(`\\textcolor{${P.green}}{30\\text{-Point Separation}}`, (x60 + x90) * 0.5, gapY - 24, 24, 'formula', {
          a: a2 * tRooms30,
          glow: 10,
        });
        g.tex(`60`, x60, axMini.y0 + 24, 21, 'formula', {color: P.gold, a: a2 * tRooms30});
        g.tex(`90`, x90, axMini.y0 + 24, 21, 'formula', {color: P.cyan, a: a2 * tRooms30});
      }
    }
  },

  // =========================================================================
  // s24: Within-Section vs. Between-Section Variability in 3D — cinema3d STAGE #3!
  // frames=4076, speechFrames=3980, holdFrames=0, maxAnimFinish<=3965
  // =========================================================================
  s24_within_vs_between_anatomy: (g, b) => {
    const intro = b.intro(0.5);
    const tStage3D = onAt(b, 298, 96); // SEG 02: "three dimensional score landscape spanning three sections[298..590]"
    const tOrbit = onAt(b, 298, 720); // silky camera yaw settle by f = 1018 << 3965 (0 shimmer on settled stage!)
    const tPeak1 = onAt(b, 682, 72); // SEG 03: "On the left sit undergraduates[668..754]"
    const tPeak2 = onAt(b, 803, 72); // SEG 03: "in the middle sits Section Two[788..875]"
    const tPeak3 = onAt(b, 954, 72); // SEG 03: "far right sit post doctoral students[934..1026]"
    const tMeans = onAt(b, 1210, 66); // SEG 04: "carries its own mean[1210..1276]"
    const tSpreads = onAt(b, 1272, 66); // SEG 04: "and its own internal spread[1272..1338]"
    const tWithinEq = onAt(b, 1482, 78); // SEG 05: "first term E[var(X | Y)] weighted average of internal widths[1482..1740]"
    const tWithinLbl = onAt(b, 1842, 66); // SEG 06: "within section variability[1842..1930]"
    const tBetween3D = onAt(b, 2456, 96); // SEG 08: "three section means themselves sit far apart across score axis[2456..2680]"
    const tBetweenEq = onAt(b, 2801, 78); // SEG 09: "var(E[X | Y]) measures between section variability[2801..3025]"
    const tBetweenLbl = onAt(b, 2960, 66); // SEG 09: "between section variability[2960..3040]"
    const tAdditive = onAt(b, 3229, 78); // SEG 10: "splits cleanly into two additive parts: within plus between[3229..3485]"
    const tOrthoLock = onAt(b, 3691, 96); // SEG 11: "Law of Total Variance quantifies orthogonally[3691..3787 <= 3965]"

    // Top Header
    safeText(g, 'Within-Group  vs.  Between-Group Variability', 960, 54, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT/CENTER HERO 3D LANDSCAPE STAGE (cinema3d.ts!) ----
    if (tStage3D > 0.005) {
      const a3 = ease(tStage3D);
      const yaw = mix(0.22, 0.34, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.44,
        dist: 9.0,
        cx: 615,
        cy: 486,
        scale: 1020,
        target: [3.0, 2.0, 0.56],
        lightDir: [0.40, -0.58, 0.71],
      });

      // Floor grid over Score x in [0, 6], Section y in [0, 4]
      drawGrid3D(g, cam, {
        xRange: [0, 6],
        yRange: [0, 4],
        z: 0,
        stepX: 1,
        stepY: 1,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.68,
        st: 1.1,
      });

      drawAxes3D(g, cam, {
        xRange: [0, 6.25],
        yRange: [0, 4.25],
        zRange: [0, 1.80],
        origin: [0, 0, 0],
        ticks: 6,
        color: P.gloss,
        a: a3 * 0.88,
        st: 2.0,
      });

      // 3D Axis labels (projected cleanly away from peaks, edges & subtitle band)
      const pAxisX = cam.project([6.48, 0, 0]);
      const pAxisY = cam.project([6.42, 2.05, 0]);
      const pAxisZ = cam.project([0, 0, 1.98]);
      if (pAxisX.visible) g.tex(`\\textcolor{${P.cyan}}{x}\\;(\\text{Score})`, pAxisX.x + 18, pAxisX.y + 18, 22, 'formula', {color: P.gloss, a: a3});
      if (pAxisY.visible) g.tex(`\\textcolor{${P.gold}}{y}\\;(\\text{Section})`, pAxisY.x + 34, pAxisY.y, 21, 'formula', {color: P.gloss, a: a3});
      if (pAxisZ.visible) g.tex(`\\textcolor{${P.lightCyan}}{f_{X\\mid Y}}`, pAxisZ.x - 18, pAxisZ.y - 12, 22, 'formula', {a: a3});

      // Three distinct section mountains: Undergrads (left), Section 2 (mid), Post-Docs (far right)
      const peaks: readonly {
        name: string;
        muX: number;
        sigX: number;
        muY: number;
        amp: number;
        color: string;
        color2: string;
        wire: string;
        tRise: number;
        labelDx: number;
        labelDy: number;
      }[] = [
        {
          name: 'Undergrads',
          muX: 1.20,
          sigX: 0.42,
          muY: 0.78,
          amp: 1.38,
          color: P.cyan,
          color2: P.blue,
          wire: P.lightCyan,
          tRise: tPeak1,
          labelDx: -20,
          labelDy: -44,
        },
        {
          name: 'Section 2',
          muX: 3.00,
          sigX: 0.50,
          muY: 2.00,
          amp: 1.18,
          color: P.gold,
          color2: P.orange,
          wire: P.yellow,
          tRise: tPeak2,
          labelDx: -10,
          labelDy: -56,
        },
        {
          name: 'Post-Docs',
          muX: 4.82,
          sigX: 0.36,
          muY: 3.22,
          amp: 1.54,
          color: P.green,
          color2: P.cyan,
          wire: P.lightCyan,
          tRise: tPeak3,
          labelDx: 22,
          labelDy: -44,
        },
      ];

      // Subtle section lane floor tracks along each y = muY
      peaks.forEach(pk => {
        if (pk.tRise <= 0.005) return;
        drawCurve3D(g, cam, [[0.15, pk.muY, 0.01], [5.85, pk.muY, 0.01]], pk.color, {
          st: 1.4,
          a: a3 * pk.tRise * 0.36,
          dashed: true,
        });
      });

      // Unified painter-sorted 3D surfaces for all three peaks!
      const surfaces: Surface3DSpec[] = [];
      peaks.forEach(pk => {
        if (pk.tRise <= 0.008) return;
        const hScale = ease(pk.tRise);
        surfaces.push({
          fn: (u, v): Vec3 => [u, v, ridge3D(u, v, pk.muX, pk.sigX, pk.muY, pk.amp * hScale)],
          uRange: [Math.max(0.05, pk.muX - 1.25), Math.min(5.95, pk.muX + 1.25)],
          vRange: [Math.max(0.08, pk.muY - 0.68), Math.min(3.92, pk.muY + 0.68)],
          opts: {
            nu: 14,
            nv: 8,
            color: pk.color,
            color2: pk.color2,
            wireColor: pk.wire,
            wireSt: 0.65,
            a: a3 * hScale * 0.64,
            shadeStrength: 0.45,
            yMaxScreen: 855,
          },
        });
      });
      if (surfaces.length > 0) {
        drawSurfaces3D(g, cam, surfaces);
      }

      // Crisp 3D centerline ridge curves + floating section titles above each crest
      peaks.forEach(pk => {
        if (pk.tRise <= 0.008) return;
        const hScale = ease(pk.tRise);
        const ridge: Vec3[] = [];
        const xMin = Math.max(0.05, pk.muX - 1.22);
        const xMax = Math.min(5.95, pk.muX + 1.22);
        for (let k = 0; k <= 28; k++) {
          const xk = mix(xMin, xMax, k / 28);
          ridge.push([xk, pk.muY, ridge3D(xk, pk.muY, pk.muX, pk.sigX, pk.muY, pk.amp * hScale)]);
        }
        drawCurve3D(g, cam, ridge, pk.color, {st: 2.8, a: a3 * hScale * 0.96, glow: 10, main: true});

        const pTop = cam.project([pk.muX, pk.muY, pk.amp * hScale]);
        if (pTop.visible) {
          safeText(g, pk.name, pTop.x + pk.labelDx, pTop.y + pk.labelDy, 22, 'anchor', {
            color: pk.color,
            a: a3 * hScale,
            weight: 700,
          });
        }
      });

      // ---- PEAK MEANS & VIOLET WITHIN-SECTION CALIPERS (SEG 04-06) ----
      const withinBoost = mix(1.0, 1.35, ease(tWithinEq));
      peaks.forEach(pk => {
        if (tMeans > 0.005) {
          const uM = ease(tMeans);
          const pCrest = cam.project([pk.muX, pk.muY, pk.amp]);
          const pBase = cam.project([pk.muX, pk.muY, 0]);
          if (pCrest.visible && pBase.visible) {
            g.line([pCrest.x, pCrest.y, pBase.x, pBase.y], P.white, 1.8, a3 * uM * 0.7, false, false, true);
            drawGlowDot(g, pBase.x, pBase.y, 5.8 * uM, P.white, {a: a3 * uM, glow: 10});
          }
        }

        if (tSpreads > 0.005) {
          const uS = ease(tSpreads);
          const calZ = pk.amp * 0.42;
          const xL = pk.muX - pk.sigX * uS;
          const xR = pk.muX + pk.sigX * uS;
          drawCurve3D(g, cam, [[xL, pk.muY, calZ], [xR, pk.muY, calZ]], P.purple, {
            st: 3.4 * withinBoost,
            a: a3 * uS * 0.96,
            glow: 14,
            main: true,
          });
          // Caliper end-jaws in 3D
          drawCurve3D(g, cam, [[xL, pk.muY, calZ - 0.14], [xL, pk.muY, calZ + 0.14]], P.purple, {
            st: 2.8,
            a: a3 * uS * 0.95,
            glow: 10,
          });
          drawCurve3D(g, cam, [[xR, pk.muY, calZ - 0.14], [xR, pk.muY, calZ + 0.14]], P.purple, {
            st: 2.8,
            a: a3 * uS * 0.95,
            glow: 10,
          });
        }
      });

      // ---- EMERALD BETWEEN-SECTION CANYON SPAN ACROSS SCORE AXIS (SEG 08-09) ----
      if (tBetween3D > 0.005) {
        const uB = ease(tBetween3D);
        // Project all 3 section means straight down to the front score axis (y = 0)
        peaks.forEach(pk => {
          const curY = mix(pk.muY, 0, uB);
          drawCurve3D(g, cam, [[pk.muX, pk.muY, 0.02], [pk.muX, curY, 0.02]], P.green, {
            st: 2.2,
            a: a3 * uB * 0.78,
            dashed: true,
            glow: 6,
          });
          const pAxis = cam.project([pk.muX, 0, 0.02]);
          if (pAxis.visible && uB > 0.45) {
            const dotA = ease((uB - 0.45) / 0.55);
            drawGlowDot(g, pAxis.x, pAxis.y, 7.2, P.green, {a: a3 * dotA, glow: 14});
          }
        });

        // Bold emerald between-section separation bar along front score axis [1.20 .. 4.82]
        const spanEnd = mix(1.20, 4.82, uB);
        drawCurve3D(g, cam, [[1.20, 0, 0.04], [spanEnd, 0, 0.04]], P.green, {
          st: 5.0,
          a: a3 * uB * 0.98,
          glow: 16,
          main: true,
        });

        // High glowing emerald canyon-bridge arcs connecting crest-to-crest across the 3 peaks!
        const bridge1: Vec3[] = [];
        const bridge2: Vec3[] = [];
        for (let k = 0; k <= 20; k++) {
          const s = (k / 20) * uB;
          const x1 = mix(1.20, 3.00, s);
          const y1 = mix(0.78, 2.00, s);
          const z1 = mix(1.38, 1.18, s) + Math.sin(s * Math.PI) * 0.24;
          bridge1.push([x1, y1, z1]);

          const x2 = mix(3.00, 4.82, s);
          const y2 = mix(2.00, 3.22, s);
          const z2 = mix(1.18, 1.54, s) + Math.sin(s * Math.PI) * 0.24;
          bridge2.push([x2, y2, z2]);
        }
        drawCurve3D(g, cam, bridge1, P.green, {st: 2.8, a: a3 * uB * 0.9, glow: 12});
        drawCurve3D(g, cam, bridge2, P.green, {st: 2.8, a: a3 * uB * 0.9, glow: 12});

        // Subtle emerald tag below front axis
        const pMidSpan = cam.project([3.0, -0.35, 0]);
        if (pMidSpan.visible) {
          safeText(g, 'Separated Section Means', pMidSpan.x, Math.min(826, pMidSpan.y + 34), 22, 'anchor', {
            color: P.green,
            a: a3 * uB,
            weight: 700,
          });
        }
      }
    }

    // ---- RIGHT ANATOMY COLUMN (x = 1225..1865, pure open black, ZERO overlaps!) ----
    const rx = 1545;
    if (tWithinEq > 0.005) {
      g.line([1210, 128, 1210, 828], P.axis, 1.3, tWithinEq * 0.45, false, false, true);

      // Component 1: Within-Section Variability (violet)
      g.tex(`\\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]}`, rx, 186, 36, 'formula', {
        a: clamp(tWithinEq * 1.4),
        write: tWithinEq,
        glow: 12,
      });
    }
    if (tWithinLbl > 0.005) {
      safeText(g, 'Within-Section Variability', rx, 248, 25, 'anchor', {
        color: P.purple,
        a: tWithinLbl,
        weight: 700,
      });
      safeText(g, 'Weighted Average of Peak Widths', rx, 286, 21, 'gloss', {
        color: P.gloss,
        a: tWithinLbl * 0.9,
      });
    }

    // Component 2: Between-Section Variability (emerald)
    if (tBetweenEq > 0.005) {
      g.line([1280, 336, 1810, 336], P.axis, 1.2, tBetweenEq * 0.48, false, false, true);
      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}\\!\\left(\\mathbb{E}[X \\mid Y]\\right)}`, rx, 404, 36, 'formula', {
        a: clamp(tBetweenEq * 1.4),
        write: tBetweenEq,
        glow: 12,
      });
    }
    if (tBetweenLbl > 0.005) {
      safeText(g, 'Between-Section Variability', rx, 466, 25, 'anchor', {
        color: P.green,
        a: tBetweenLbl,
        weight: 700,
      });
      safeText(g, 'Spread Among Section Means', rx, 504, 21, 'gloss', {
        color: P.gloss,
        a: tBetweenLbl * 0.9,
      });
    }

    // Grand Orthogonal Additive Split (SEG 10-11, y = 556..825 << 885!)
    if (tAdditive > 0.005) {
      g.line([1260, 558, 1830, 558], P.gold, 1.6, tAdditive * 0.65, false, false, false, 6);
      g.tex(
        `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\text{Within}} \\;+\\; \\textcolor{${P.green}}{\\text{Between}}`,
        rx,
        626,
        34,
        'formula',
        {color: P.white, a: clamp(tAdditive * 1.4), write: tAdditive, glow: 12},
      );
    }

    if (tOrthoLock > 0.005) {
      // Crisp miniature orthogonal right-triangle glyph confirming exact Pythagorean variance addition!
      const ox = 1320;
      const oy = 794;
      const uO = ease(tOrthoLock);
      g.line([ox, oy, ox + 58 * uO, oy], P.green, 3.0, tOrthoLock, false, true, false, 8);
      g.line([ox + 58, oy, ox + 58, oy - 38 * uO], P.purple, 3.0, tOrthoLock, false, true, false, 8);
      g.line([ox, oy, ox + 58 * uO, oy - 38 * uO], P.cyan, 2.8, tOrthoLock, false, true, false, 8);
      g.path(
        [
          [ox + 48, oy],
          [ox + 48, oy - 10],
          [ox + 58, oy - 10],
        ],
        P.gold,
        1.8,
        tOrthoLock * 0.9,
        false,
        false,
        4,
      );

      safeText(g, 'Orthogonal Additive Split', 1585, 712, 23, 'anchor', {
        color: P.gold,
        a: tOrthoLock,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
        1618,
        778,
        24,
        'formula',
        {color: P.white, a: clamp(tOrthoLock * 1.4), write: tOrthoLock, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
