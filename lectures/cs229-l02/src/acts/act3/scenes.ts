// Stanford CS229 L02 · Act 3 (LMS Derivation, Contour Orthogonality & Batch Gradient Descent) — True 3B1B v4.
// 10 scenes (l02_21..l02_30): Pure English + LaTeX, 0-jitter locked 2D camera, 85–90% living 2D/3D geometry,
// plus archival 300gsm cotton-paper + watercolor/fountain-pen plate on s06 (#26, Ma & Ng Notes §1.1 p. 12).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ALPHA_LARGE_W,
  ALPHA_RIGHT_W,
  ALPHA_SMALL_W,
  BOWL_SLICE_LEVELS,
  MILLION_STARS,
  NOTES_CONTOUR_LEVELS,
  NOTES_GD_TRAJ,
  PORTLAND_49,
  PORTLAND_GD_PATH,
  PORTLAND_THETA1_OPT,
  PORTLAND_THETA2_OPT,
  bowlEllipse3D,
  bowlEllipsePt3D,
  notesContourPts,
  notesGrad,
  portlandContour,
  portlandThetaAt,
  sampleIterate,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v3 Geometric Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function clampX(x: number): number {
  return Math.max(76, Math.min(1844, x));
}

function drawGear(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  teeth: number,
  angle: number,
  color: string,
  a: number,
  glow = 10,
  main = true,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const total = teeth * 4;
  for (let i = 0; i < total; i++) {
    const th = angle + (i / total) * Math.PI * 2;
    const ph = i % 4;
    const r = ph === 1 || ph === 2 ? rOuter : rInner;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, line: color, st: 2.0, a, fillAlpha: 0.16, glow, main});
  drawRing(g, cx, cy, rInner * 0.44, color, {st: 2.0, a: a * 0.9, glow: glow * 0.6});
}

function drawHouseGlyph(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  a: number,
  glow = 0,
  main = false,
): void {
  if (a <= 0.005 || size <= 1) return;
  const hw = size * 0.5;
  const hh = size * 0.46;
  const roofY = cy - hh;
  const eaveY = cy - hh * 0.1;
  const botY = cy + hh;
  g.poly(
    [
      [cx, roofY],
      [cx + hw * 1.15, eaveY],
      [cx + hw * 0.85, eaveY],
      [cx + hw * 0.85, botY],
      [cx - hw * 0.85, botY],
      [cx - hw * 0.85, eaveY],
      [cx - hw * 1.15, eaveY],
    ],
    {fill: color, line: color, st: 1.2, a, fillAlpha: 0.24, glow, main},
  );
}

function drawCurlyBraceV(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  dir: 1 | -1,
  color: string,
  a: number,
  glow = 10,
  main = true,
): void {
  if (a <= 0.005) return;
  const ym = (y0 + y1) * 0.5;
  const span = 22 * dir;
  const midX = x + span;
  const tipX = x + span * 1.85;
  g.bezier([x, y0], [midX, y0], [x + span * 0.2, ym - 18], [tipX, ym], color, {st: 2.6, a, glow, main});
  g.bezier([tipX, ym], [x + span * 0.2, ym + 18], [midX, y1], [x, y1], color, {st: 2.6, a, glow, main});
}

function drawPolylineProgress(
  g: Stage,
  pts: readonly Point[],
  progress: number,
  color: string,
  st: number,
  a: number,
  glow = 0,
  main = true,
  dashed = false,
): Point | null {
  const u = clamp(progress);
  if (a <= 0.005 || pts.length < 2 || u <= 0.001) return null;
  const segCount = pts.length - 1;
  const total = u * segCount;
  const full = Math.floor(total);
  const frac = total - full;
  const out: Point[] = [];
  for (let i = 0; i <= Math.min(full, segCount); i++) {
    out.push(pts[i]);
  }
  let tip: Point = out[out.length - 1];
  if (full < segCount && frac > 0.001) {
    const aPt = pts[full];
    const bPt = pts[full + 1];
    tip = [mix(aPt[0], bPt[0], frac), mix(aPt[1], bPt[1], frac)];
    out.push(tip);
  }
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
  return tip;
}

function drawXMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  st: number,
  a: number,
): void {
  if (a <= 0.005) return;
  g.line([cx - r, cy - r, cx + r, cy + r], color, st, a);
  g.line([cx - r, cy + r, cx + r, cy - r], color, st, a);
}

// ===========================================================================
// s01 · l02_21_single_example_derivative_start (2835f)
// Single-example simplification -> Chain rule -> Exponent 2 arcs down to cancel 1/2
// ===========================================================================
const S01_DATA_AX = createAxes2D({
  x0: 190,
  y0: 822,
  x1: 830,
  y1: 458,
  xRange: [0, 10],
  yRange: [0, 10],
});

const S01_QUAD_AX = createAxes2D({
  x0: 1090,
  y0: 822,
  x1: 1730,
  y1: 458,
  xRange: [-3.2, 3.2],
  yRange: [0, 5.4],
});

const S01_SAMPLES: readonly (readonly [number, number])[] = [
  [1.4, 2.2],
  [2.6, 3.8],
  [3.9, 4.1],
  [5.4, 7.6], // highlighted single training example (x, y)
  [6.8, 6.2],
  [8.1, 8.3],
  [9.0, 8.9],
];

function singleExampleDerivativeStart(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSingle = on(b, 'single', 46);
  const tDrop = on(b, 'dropSum', 54);
  const tCost = on(b, 'singleCost', 44);
  const tPart = on(b, 'partial', 44);
  const tExp = on(b, 'expDrop', 72);
  const tCancel = on(b, 'cancel', 48);
  const tChain = on(b, 'chainRule', 48);

  // --- Upper Derivation Stage (y = 95..412) ---
  const [fullOut, singleIn] = phaseSwap(tDrop);
  const row1Y = mix(170, 114, tPart);
  if (fullOut > 0.005) {
    g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}\\,\\textcolor{${P.gold}}{\\sum_{i=1}^{m}}\\bigl(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.white}}{y^{(i)}}\\bigr)^2`,
      960,
      row1Y,
      44,
      'formula',
      {a: intro * fullOut, write: onAt(b, 12, 42)},
    );
  }
  if (singleIn > 0.005) {
    const dimTop = mix(1, 0.42, tPart);
    g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}\\bigl(\\textcolor{${P.green}}{h_\\theta(x)} - \\textcolor{${P.white}}{y}\\bigr)^2`,
      960,
      row1Y,
      46,
      'formula',
      {a: singleIn * dimTop, write: 1},
    );
  }

  g.line([190, 412, 1730, 412], P.axis, 1.3, intro * 0.42, false, true);

  // Row 2: Partial derivative with luminous gold exponent 2 arcing to cancel 1/2
  if (tPart > 0.005) {
    const row2Y = mix(260, 228, tChain);
    const dimMid = mix(1, 0.72, tChain);
    g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,J(\\theta) = \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.gold}}{\\frac{1}{2}}\\bigl(\\textcolor{${P.green}}{h_\\theta(x)} - \\textcolor{${P.white}}{y}\\bigr)^{\\textcolor{${P.gold}}{2}}`,
      960,
      row2Y,
      44,
      'formula',
      {a: tPart * dimMid, write: on(b, 'partial', 44)},
    );

    if (tExp > 0.005) {
      const pStart: Point = [1252, row2Y - 26];
      const pEnd: Point = [1002, row2Y - 22];
      const c1: Point = [1202, row2Y - 102];
      const c2: Point = [1062, row2Y - 102];
      const arcFade = mix(1, 0.3, tChain);
      g.bezier(pStart, c1, c2, pEnd, P.gold, {st: 2.8, a: tExp * 0.9 * arcFade, t: tExp, arrow: true, glow: 12, main: true});

      const u = tExp;
      const mu = 1 - u;
      const bx = mu * mu * mu * pStart[0] + 3 * mu * mu * u * c1[0] + 3 * mu * u * u * c2[0] + u * u * u * pEnd[0];
      const by = mu * mu * mu * pStart[1] + 3 * mu * mu * u * c1[1] + 3 * mu * u * u * c2[1] + u * u * u * pEnd[1];
      drawGlowDot(g, bx, by, 7.2 * (1 - 0.55 * tCancel), P.gold, {a: tExp * arcFade, glow: 14});
    }

    if (tCancel > 0.005) {
      const ca = tCancel * mix(1, 0.5, tChain);
      g.line([982, row2Y + 26, 1020, row2Y - 26], P.gold, 3.0, ca, false, false, false, 12);
      g.line([1238, row2Y - 8, 1266, row2Y - 40], P.gold, 3.0, ca, false, false, false, 12);
      const burstR = mix(10, 40, tCancel);
      drawRing(g, 1001, row2Y, burstR, P.gold, {st: 2.0, a: (1 - tCancel * 0.78) * ca, glow: 14});
    }
  }

  // Row 3: Clean chain-rule product
  if (tChain > 0.005) {
    g.tex(`= \\bigl(\\textcolor{${P.coral}}{h_\\theta(x) - y}\\bigr)\\cdot\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\bigl(\\textcolor{${P.green}}{h_\\theta(x)} - \\textcolor{${P.white}}{y}\\bigr)`,
      960,
      352,
      46,
      'formula',
      {a: tChain, write: on(b, 'chainRule', 48), glow: 8},
    );
  }

  // --- Lower-Left Stage: m samples isolate into 1 single example (x, y) ---
  drawAxes2D(g, S01_DATA_AX, {
    a: intro * 0.9,
    xTicks: [2, 5, 8],
    yTicks: [2, 5, 8],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`x`, S01_DATA_AX.x1 + 24, S01_DATA_AX.y0, 24, 'formula', {color: P.gloss, a: intro * 0.85});
  g.tex(`y`, S01_DATA_AX.x0 - 22, S01_DATA_AX.y1 - 8, 24, 'formula', {color: P.gloss, a: intro * 0.85});

  const lineFn = (x: number) => 1.1 + 0.72 * x;
  drawCurve2D(g, S01_DATA_AX, lineFn, {color: P.green, st: 3.0, a: intro * 0.92, glow: 10, main: true});

  S01_SAMPLES.forEach(([sx, sy], idx) => {
    const isHero = idx === 3;
    const dotA = isHero ? intro : intro * mix(0.88, 0.16, tSingle);
    const px = S01_DATA_AX.px(sx);
    const py = S01_DATA_AX.py(sy);
    const hy = S01_DATA_AX.py(lineFn(sx));
    if (isHero) {
      const resA = Math.max(intro * 0.55, tCost);
      g.line([px, py, px, hy], P.coral, 3.4, resA, false, true, false, 12);
      drawGlowDot(g, px, hy, 5.2, P.green, {a: resA, glow: 8});
      drawGlowDot(g, px, py, 7.6, P.cyan, {a: dotA, glow: 14, main: true});
      drawRing(g, px, py, mix(22, 15, tSingle), P.gold, {st: 2.0, a: tSingle * 0.92, glow: 10});
      g.tex(`(x, y)`, px + 18, py - 14, 24, 'formula', {color: P.lightCyan, a: tSingle, align: 'left'});
      g.tex(`h_\\theta(x)-y`, px - 18, (py + hy) * 0.5 - 6, 22, 'formula', {color: P.coral, a: resA * 0.95, align: 'right'});
    } else {
      drawGlowDot(g, px, py, 5.2, P.cyan, {a: dotA, glow: 4});
    }
  });

  // --- Lower-Right Stage: Geometric 1/2 r^2 parabola & tangent slope = r ---
  drawAxes2D(g, S01_QUAD_AX, {
    a: intro * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [2, 4],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`r`, S01_QUAD_AX.x1 + 24, S01_QUAD_AX.y0, 24, 'formula', {color: P.gloss, a: intro * 0.85});

  const quadFn = (r: number) => 0.5 * r * r;
  drawCurve2D(g, S01_QUAD_AX, quadFn, {color: P.coral, st: 3.2, a: intro * 0.95, glow: 10, main: true});

  const r0 = 1.9;
  const j0 = quadFn(r0);
  const tangA = Math.max(tPart * 0.45, tCancel);
  if (tangA > 0.01) {
    const rA = r0 - 1.15;
    const rB = r0 + 0.95;
    g.line(
      [S01_QUAD_AX.px(rA), S01_QUAD_AX.py(j0 + r0 * (rA - r0)), S01_QUAD_AX.px(rB), S01_QUAD_AX.py(j0 + r0 * (rB - r0))],
      P.gold,
      2.8,
      tangA,
      false,
      true,
      false,
      12,
    );
    drawGlowDot(g, S01_QUAD_AX.px(r0), S01_QUAD_AX.py(j0), 6.8, P.gold, {a: tangA, glow: 14});
    g.tex(`\\frac{d}{dr}\\bigl(\\frac{1}{2}r^2\\bigr) = r`, 1190, 520, 26, 'formula', {color: P.gold, a: tangA, align: 'left'});
  }
  g.tex(`\\frac{1}{2}(h_\\theta(x)-y)^2`, 1705, 488, 24, 'formula', {color: P.coral, a: intro * 0.92, align: 'right'});
}

// ===========================================================================
// s02 · l02_22_chain_rule_isolate_xj (2708f)
// Term-by-term expansion -> partial/partial theta_j scan -> non-j terms vanish to 0 -> (h_theta(x) - y) x_j
// ===========================================================================
function chainRuleIsolateXj(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tExp = on(b, 'expand', 48);
  const tPartJ = on(b, 'partialJ', 54);
  const tVanish = on(b, 'vanish', 64);
  const tSurv = on(b, 'survive', 52);
  const tExt = on(b, 'extractXj', 52);
  const tFinal = on(b, 'finalResult', 44);

  // --- Top Reference Row (y = 108) ---
  const topDim = mix(0.95, 0.36, tVanish);
  g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,J(\\theta) = \\bigl(\\textcolor{${P.coral}}{h_\\theta(x) - y}\\bigr) \\cdot \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\bigl(\\textcolor{${P.green}}{h_\\theta(x)} - \\textcolor{${P.white}}{y}\\bigr)`,
    960,
    108,
    38,
    'formula',
    {a: intro * topDim, write: onAt(b, 12, 42)},
  );

  // Subtle downward zoomRibbon connecting inner parenthesis to expanded sum
  if (tExp > 0.01) {
    g.zoomRibbon([1185, 1465, 144], [235, 1685, 244], P.green, {
      fill2: P.cyan,
      line: P.lightCyan,
      st: 1.4,
      a: tExp * mix(0.55, 0.16, tVanish),
      fillAlpha: 0.1,
      t: tExp,
      main: true,
    });
  }

  // --- Middle Main Unified Single-Call Expanded Sum (y = 284) ---
  if (tExp > 0.005) {
    const [aBright, aDimmed] = crossfade(tVanish);
    if (aBright > 0.005) {
      g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\Bigl(\\theta_0 x_0 \\;+\\; \\theta_1 x_1 \\;+\\; \\cdots \\;+\\; \\textcolor{${P.gold}}{\\theta_j}\\textcolor{${P.cyan}}{x_j} \\;+\\; \\cdots \\;+\\; \\theta_n x_n \\;-\\; y\\Bigr)`,
        960,
        284,
        40,
        'formula',
        {a: tExp * aBright, write: on(b, 'expand', 48)},
      );
    }
    if (aDimmed > 0.005) {
      g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\Bigl(\\textcolor{${P.axis}}{\\theta_0 x_0 \\;+\\; \\theta_1 x_1 \\;+\\; \\cdots \\;+} \\;\\textcolor{${P.gold}}{\\theta_j}\\textcolor{${P.cyan}}{x_j}\\; \\textcolor{${P.axis}}{+\\; \\cdots \\;+\\; \\theta_n x_n \\;-\\; y}\\Bigr)`,
        960,
        284,
        40,
        'formula',
        {a: tExp * aDimmed, write: 1, glow: 6 * tSurv},
      );
    }
  }

  // --- Architectural Term-by-Term Derivative Sieve (y = 344..566) ---
  const laneXs = [615, 765, 1018, 1284, 1408] as const;
  const laneTop = 342;
  const laneBot = 528;
  const nodeY = 568;

  // Cue-locked scanning golden beam sweeping smoothly across all 5 terms from partialJ -> vanish
  const fStartScan = cueFrame(b, 'partialJ');
  const fEndScan = cueFrame(b, 'vanish');
  const scanProg = clamp((b.frame - fStartScan) / Math.max(1, fEndScan - fStartScan));
  const scanA = on(b, 'partialJ', 30) * (1 - on(b, 'vanish', 45));
  if (scanA > 0.005) {
    const sx = mix(560, 1460, ease(scanProg));
    g.line([sx, 232, sx, 574], P.gold, 2.4, scanA * 0.72, false, false, true, 12);
    drawGlowDot(g, sx, 232, 6.0, P.gold, {a: scanA, glow: 14});
  }

  const sieveA = Math.max(tExp * 0.45, tPartJ);
  if (sieveA > 0.005) {
    g.line([230, laneBot, 1690, laneBot], P.axis, 1.4, sieveA * 0.42, false, true);

    laneXs.forEach((lx, idx) => {
      const isJ = idx === 2;
      if (isJ) {
        const [cMuted, cLive] = crossfade(Math.max(tVanish * 0.65, tSurv));
        if (cMuted > 0.01) {
          g.line([lx, laneTop, lx, laneBot], P.axis, 2.0, sieveA * cMuted * 0.6, true, true);
        }
        if (cLive > 0.01) {
          g.zoomRibbon([lx - 42, lx + 42, laneTop], [lx - 18, lx + 18, laneBot], P.gold, {
            fill2: P.cyan,
            line: P.gold,
            st: 2.0,
            a: sieveA * cLive * 0.92,
            fillAlpha: 0.24,
            t: 1,
            glow: 12,
            main: true,
          });
          drawRing(g, lx, nodeY, 30, P.cyan, {
            st: 2.2,
            a: sieveA * cLive * 0.88,
            glow: 12,
          });
        }
        const xjA = Math.max(tSurv * 0.45, tExt);
        if (xjA > 0.01) {
          g.tex(`\\textcolor{${P.cyan}}{x_j}`, lx, nodeY + 2, 42, 'formula', {a: xjA, glow: 12});
        }
      } else {
        const dropA = sieveA * mix(0.75, 0.34, tSurv);
        g.line([lx, laneTop, lx, laneBot - 6], P.axis, 1.8, dropA, true, true, true);
        const zeroA = Math.max(tPartJ * 0.35, tVanish) * mix(1, 0.58, tFinal);
        if (zeroA > 0.01) {
          g.tex(`0`, lx, nodeY, 32, 'formula', {color: P.gloss, a: zeroA * 0.72});
        }
        if (tVanish > 0.05) {
          g.line([lx - 22, laneTop + 34, lx + 22, laneTop + 10], P.coral, 2.0, tVanish * mix(0.65, 0.34, tFinal));
        }
      }
    });

    // Ultra-sparse 1–2 word English labels flanking the sieve
    if (tVanish > 0.05) {
      safeText(g, 'Vanish', 435, 452, 22, 'gloss', {color: P.gloss, a: tVanish * mix(0.9, 0.62, tFinal)});
      safeText(g, 'Constant', 1555, 452, 22, 'gloss', {color: P.gloss, a: tVanish * mix(0.9, 0.62, tFinal)});
    }
    if (tSurv > 0.05) {
      safeText(g, 'Survives', 1018, 450, 22, 'anchor', {color: P.gold, a: tSurv * 0.96, weight: 700});
    }
  }

  // --- Bottom Grand Final Result Spotlight (y = 650..815) ---
  if (tFinal > 0.005) {
    const fSpan = 540 * tFinal;
    g.line([960 - fSpan, 640, 960 + fSpan, 640], P.gold, 1.6, tFinal * 0.5, false, true);
    g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,J(\\theta) = \\bigl(\\textcolor{${P.coral}}{h_\\theta(x) - y}\\bigr)\\,\\textcolor{${P.cyan}}{x_j}`,
      960,
      736,
      56,
      'formula',
      {a: tFinal, write: on(b, 'finalResult', 44), glow: 12},
    );
    g.line([960 - fSpan * 0.72, 804, 960 + fSpan * 0.72, 804], P.cyan, 2.2, tFinal * 0.75, false, true, false, 10);
  } else if (tExt > 0.01) {
    g.bezier([1020, 602], [1020, 655], [960, 665], [960, 705], P.cyan, {
      st: 2.2,
      a: tExt * (1 - tFinal) * 0.7,
      t: tExt,
      arrow: true,
      glow: 8,
    });
  }
}

// ===========================================================================
// s03 · l02_23_lms_widrow_hoff_rule (2560f)
// Sign flip -> LMS / Widrow-Hoff rule -> Twin proportional-force residual gauges
// ===========================================================================
const S03_LEFT_AX = createAxes2D({
  x0: 150,
  y0: 660,
  x1: 830,
  y1: 355,
  xRange: [0, 10],
  yRange: [0, 10],
});

const S03_RIGHT_AX = createAxes2D({
  x0: 1090,
  y0: 660,
  x1: 1770,
  y1: 355,
  xRange: [0, 10],
  yRange: [0, 10],
});

function lmsWidrowHoffRule(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFlip = on(b, 'negFlip', 74);
  const tLms = on(b, 'lmsName', 44);
  const tWid = on(b, 'widrow', 44);
  const tSmall = on(b, 'smallErr', 58);
  const tBig = on(b, 'bigErr', 64);

  // --- Upper Formula Stage (y = 140..270): Sign-flip phaseSwap into LMS / Widrow-Hoff Rule ---
  const [subOut, lmsIn] = phaseSwap(tFlip);
  if (subOut > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} \\;\\textcolor{${P.coral}}{-}\\; \\alpha\\bigl(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.white}}{y^{(i)}}\\bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      960,
      142,
      48,
      'formula',
      {a: intro * subOut, write: onAt(b, 12, 42)},
    );
  }
  if (lmsIn > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} \\;\\textcolor{${P.green}}{+}\\; \\alpha\\bigl(\\textcolor{${P.coral}}{y^{(i)} - h_\\theta(x^{(i)})}\\bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      960,
      142,
      50,
      'formula',
      {a: lmsIn, write: 1, glow: 10 * tLms},
    );
    const barW = 590 * Math.max(lmsIn * 0.5, tLms);
    g.line([960 - barW, 206, 960 + barW, 206], P.gold, 1.8, lmsIn * 0.62, false, true, false, 8);
  }

  // Minimal 3-word English rule name directly beneath equation
  const nameA = Math.max(tLms, tWid);
  if (nameA > 0.005) {
    safeText(g, 'LMS · Widrow–Hoff', 960, 250, 24, 'anchor', {
      color: P.gold,
      a: nameA * 0.95,
      weight: 700,
    });
  }

  g.line([960, 330, 960, 835], P.axis, 1.4, intro * 0.4, false, false, true);

  // --- Left Twin Stage: Small Residual -> Tiny Step ---
  const leftFocus = mix(0.68, 1.0, tSmall) * mix(1.0, 0.62, tBig);
  const leftA = intro * leftFocus;
  drawAxes2D(g, S03_LEFT_AX, {a: leftA, xTicks: [2, 5, 8], yTicks: [2, 6, 10], gridAlpha: 0.1, main: true});

  const leftSlope = mix(0.76, 0.785, tSmall);
  const leftFn = (x: number) => 1.2 + leftSlope * x;
  drawCurve2D(g, S03_LEFT_AX, leftFn, {color: P.green, st: 3.4, a: leftA, glow: 10, main: true});

  const lxVal = 6.5;
  const lyTrue = 6.55;
  const lyPred = leftFn(lxVal);
  const lpx = S03_LEFT_AX.px(lxVal);
  const lpyT = S03_LEFT_AX.py(lyTrue);
  const lpyP = S03_LEFT_AX.py(lyPred);
  g.line([lpx, lpyP, lpx, lpyT], P.coral, 3.0, leftA, false, true, false, 8);
  drawGlowDot(g, lpx, lpyT, 7.2, P.white, {a: leftA, glow: 10});
  drawGlowDot(g, lpx, lpyP, 5.2, P.green, {a: leftA, glow: 8});
  g.tex(`y - h_\\theta(x) \\approx 0`, 375, 412, 26, 'formula', {color: P.lightCyan, a: leftA * 0.95});

  const lGaugeX = 240;
  const lGaugeW = 500;
  const gaugeY = 768;
  g.line([lGaugeX, gaugeY, lGaugeX + lGaugeW, gaugeY], P.axis, 2.2, leftA * 0.65, false, true);
  g.gradRect([lGaugeX, gaugeY - 12, 26, 24], P.cyan, P.green, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.4,
    a: leftA,
    glow: 6,
    main: true,
  });
  g.tex(`\\Delta\\theta_j \\approx 0`, lGaugeX + 14, gaugeY - 36, 24, 'formula', {color: P.lightCyan, a: leftA, align: 'left'});
  safeText(g, 'Small Error', 490, 828, 22, 'anchor', {color: P.lightCyan, a: leftA * 0.92, weight: 700});

  // --- Right Twin Stage: Large Residual -> Strong Corrective Pull ---
  const rightFocus = mix(0.68, 1.0, tBig);
  const rightA = intro * rightFocus;
  drawAxes2D(g, S03_RIGHT_AX, {a: rightA, xTicks: [2, 5, 8], yTicks: [2, 6, 10], gridAlpha: 0.1, main: true});

  const rightSlope = mix(0.32, 0.72, tBig);
  const rightFn = (x: number) => 1.1 + rightSlope * x;
  drawCurve2D(g, S03_RIGHT_AX, rightFn, {color: P.green, st: 3.4, a: rightA, glow: 12, main: true});

  const rxVal = 6.5;
  const ryTrue = 8.4;
  const ryPred = rightFn(rxVal);
  const rpx = S03_RIGHT_AX.px(rxVal);
  const rpyT = S03_RIGHT_AX.py(ryTrue);
  const rpyP = S03_RIGHT_AX.py(ryPred);
  g.line([rpx, rpyP, rpx, rpyT + 14], P.coral, 4.2, rightA, true, true, false, 14);
  drawGlowDot(g, rpx, rpyT, 7.6, P.white, {a: rightA, glow: 12});
  drawGlowDot(g, rpx, rpyP, 5.4, P.green, {a: rightA, glow: 8});
  g.tex(`\\bigl|y - h_\\theta(x)\\bigr| \\gg 0`, 1320, 412, 26, 'formula', {color: P.coral, a: rightA * 0.96});

  const rGaugeX = 1160;
  const rGaugeW = 500;
  const bigBarW = mix(220, 385, tBig);
  g.line([rGaugeX, gaugeY, rGaugeX + rGaugeW, gaugeY], P.axis, 2.2, rightA * 0.65, false, true);
  g.gradRect([rGaugeX, gaugeY - 14, bigBarW, 28], P.coral, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 1.6,
    a: rightA,
    glow: 12 * tBig,
    main: true,
  });
  g.line([rGaugeX + bigBarW + 8, gaugeY, rGaugeX + bigBarW + 44, gaugeY], P.gold, 3.2, rightA, true, false, false, 10);
  g.tex(`\\Delta\\theta_j`, rGaugeX + bigBarW * 0.5, gaugeY - 36, 24, 'formula', {color: P.gold, a: rightA});
  safeText(g, 'Large Error', 1430, 828, 22, 'anchor', {color: P.coral, a: rightA * 0.95, weight: 700});
}

// ===========================================================================
// s04 · l02_24_sum_over_m_examples (2311f)
// Linearity of derivative -> m parallel ribbons into giant sum -> Eq. 1.1 scalar -> compact vector form
// ===========================================================================
function sumOverMExamples(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tM = on(b, 'bringM', 56);
  const tLin = on(b, 'linear', 48);
  const tLoop = on(b, 'repeatLoop', 46);
  const tScalar = on(b, 'scalarEq', 48);
  const tVec = on(b, 'vectorEq', 48);

  // --- Upper Left-to-Center: m Parallel Sample Residual Streams converging into Giant Sum Hub ---
  const hubX = 760;
  const hubY = 264;
  const laneCount = 7;
  const laneYs = [118, 166, 214, 264, 314, 362, 410];
  const barLens = [92, 64, 112, 82, 54, 104, 74];
  // Smooth monotonic flow that settles cleanly before stableFrames[1] (zero idle shimmer!)
  const flowTravel = ease(b.frame / 2100) * 2.4;

  for (let i = 0; i < laneCount; i++) {
    const isCenter = i === 3;
    const spreadT = isCenter ? 1 : tM;
    const ly = mix(hubY, laneYs[i], spreadT);
    const la = isCenter ? intro : intro * tM * (i === 5 ? 0.55 : 0.92);
    if (la <= 0.01) continue;

    const sx = 178;
    const bw = barLens[i] * (0.4 + 0.6 * spreadT);
    const barCol = i % 2 === 0 ? P.cyan : P.lightCyan;
    drawGlowDot(g, sx, ly, isCenter ? 6.2 : 4.8, barCol, {a: la, glow: 8, main: i === 0 || i === laneCount - 1});
    g.gradRect([sx + 18, ly - 7, bw, 14], barCol, P.coral, {
      dir: 'x',
      line: barCol,
      st: 1.0,
      a: la * 0.82,
      glow: 4,
      main: i === 0 || i === laneCount - 1,
    });

    const startX = sx + 22 + bw;
    g.bezier([startX, ly], [startX + 125, ly], [hubX - 135, hubY], [hubX - 58, hubY], i % 2 === 0 ? P.cyan : P.gold, {
      st: isCenter ? 2.6 : 1.8,
      a: la * mix(0.65, 0.85, tLin),
      t: Math.max(intro * 0.5, tM),
      glow: isCenter ? 10 : 5,
      main: i === 0 || i === laneCount - 1,
    });

    const ph = (flowTravel + i * 0.143) % 1;
    const mu = 1 - ph;
    const px =
      mu * mu * mu * startX + 3 * mu * mu * ph * (startX + 125) + 3 * mu * ph * ph * (hubX - 135) + ph * ph * ph * (hubX - 58);
    const py = mu * mu * mu * ly + 3 * mu * mu * ph * ly + 3 * mu * ph * ph * hubY + ph * ph * ph * hubY;
    g.dot(px, py, 3.2, P.gold, la * 0.85, false, 8);
  }
  g.tex(`i = 1`, 145, 118, 22, 'formula', {color: P.lightCyan, a: tM * 0.9, align: 'right'});
  g.tex(`\\vdots`, 125, 264, 24, 'formula', {color: P.gloss, a: tM * 0.8, align: 'center'});
  g.tex(`i = m`, 145, 410, 22, 'formula', {color: P.lightCyan, a: tM * 0.9, align: 'right'});

  // Central Giant Golden Summation Hub (generous breathing room around \sum_{i=1}^m)
  drawRing(g, hubX, hubY, 64, P.gold, {st: 2.6, a: Math.max(intro * 0.45, tM) * 0.9, glow: 14, main: true});
  drawRing(g, hubX, hubY, 78, P.gold, {st: 1.4, a: tLin * 0.5, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\sum_{i=1}^{m}}`, hubX, hubY, 42, 'formula', {a: Math.max(intro * 0.55, tM), glow: 12});

  // --- Upper Right: Linearity of Derivative Equation (y = 264) ---
  if (tLin > 0.005) {
    g.line([hubX + 74, hubY, 892, hubY], P.gold, 2.4, tLin * 0.85, true, true, false, 10);
    g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,J(\\theta) = \\textcolor{${P.gold}}{\\sum_{i=1}^{m}}\\bigl(\\textcolor{${P.coral}}{h_\\theta(x^{(i)}) - y^{(i)}}\\bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      1365,
      hubY,
      37,
      'formula',
      {a: tLin, write: on(b, 'linear', 48)},
    );
    g.line([920, 332, 1745, 332], P.gold, 1.4, tLin * 0.42, false, true);
    safeText(g, 'Linearity', 1365, 174, 22, 'anchor', {color: P.gold, a: tLin * 0.9, weight: 700});
  }

  g.line([178, 480, 1745, 480], P.axis, 1.3, intro * 0.42, false, true);

  // --- Lower Stage: Scalar Loop (Eq. 1.1) -> Luminous Funnel -> Compact Vectorized Form ---
  if (tLoop > 0.005 || tScalar > 0.005) {
    const scA = Math.max(tLoop * 0.6, tScalar);
    const scDim = mix(1.0, 0.55, tVec);
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha\\,\\textcolor{${P.gold}}{\\sum_{i=1}^{m}}\\bigl(\\textcolor{${P.coral}}{y^{(i)} - h_\\theta(x^{(i)})}\\bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}} \\quad (\\forall\\, j = 0,\\dots,n)`,
      960,
      562,
      40,
      'formula',
      {a: scA * scDim, write: on(b, 'scalarEq', 48)},
    );
  }

  if (tVec > 0.005) {
    g.zoomRibbon([340, 1580, 614], [580, 1340, 686], P.cyan, {
      fill2: P.gold,
      line: P.lightCyan,
      st: 1.5,
      a: tVec * 0.65,
      fillAlpha: 0.14,
      t: tVec,
      glow: 8,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta} := \\textcolor{${P.gold}}{\\theta} + \\alpha\\,\\textcolor{${P.gold}}{\\sum_{i=1}^{m}}\\bigl(\\textcolor{${P.coral}}{y^{(i)} - h_\\theta(x^{(i)})}\\bigr)\\,\\textcolor{${P.cyan}}{x^{(i)}}`,
      960,
      760,
      50,
      'formula',
      {a: tVec, write: on(b, 'vectorEq', 48), glow: 12},
    );
    g.line([510, 824, 1410, 824], P.gold, 2.0, tVec * 0.7, false, true, false, 10);
  }
}

// ===========================================================================
// s05 · l02_25_convex_bowl_to_contours (2227f) — 3D CINEMA STAGE!
// 3D convex quadratic bowl -> 6 luminous horizontal slice planes -> vertical projection ->
// Smooth cinematic camera dive to overhead elliptical contour map + unique global minimum theta*
// ===========================================================================
function convexBowlToContours(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBowl = on(b, 'bowl3d', 52);
  const tSlice = on(b, 'slicePlanes', 96);
  const tProj = on(b, 'projectDown', 72);
  // Long 170-frame smooth overhead dive (1818..1988) -> locked flat well before stableFrames[1]=2195
  const tDive = on(b, 'contours', 170);
  const tEq = on(b, 'equalCost', 48);
  const tMin = on(b, 'globalMin', 48);

  // Smooth one-way orbit settling before dive, then rock-steady pure overhead view (0 shimmer!)
  const fDiveStart = cueFrame(b, 'contours');
  const yawOrbit = mix(-0.68, -0.32, ease(b.frame / Math.max(1, fDiveStart)));
  const yaw = mix(yawOrbit, 0.0, tDive);
  const pitch = mix(0.42, 1.545, tDive);
  const dist = mix(6.15, 5.95, tDive);
  const targetZ = mix(0.68, 0.0, tDive);
  const camCy = mix(468, 474, tDive);
  const camScale = mix(865, 895, tDive);

  const cam = makeCam3D({
    yaw,
    pitch,
    dist,
    cx: 810,
    cy: camCy,
    scale: camScale,
    target: [0, 0, targetZ],
    lightDir: [0.38, -0.52, 0.76],
  });

  // --- Top Floating Unified Equation (y = 74) ---
  g.tex(`J(\\textcolor{${P.gold}}{\\theta_0}, \\textcolor{${P.gold}}{\\theta_1}) = \\frac{1}{2}\\sum_{i=1}^{m}\\bigl(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.white}}{y^{(i)}}\\bigr)^2`,
    960,
    74,
    38,
    'formula',
    {a: intro * 0.96, write: onAt(b, 16, 44)},
  );

  // --- 1. Base Parameter Plane Grid (z = 0) & 3D Axes ---
  const half = 2.05;
  drawGrid3D(g, cam, {
    xRange: [-half, half],
    yRange: [-half, half],
    z: 0,
    stepX: half / 2.5,
    stepY: half / 2.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * mix(0.28, 0.22, tDive),
    borderAlpha: intro * 0.78,
    st: 1.2,
    main: true,
  });

  const axes3DA = intro * (1 - ease((tDive - 0.08) / 0.52));
  if (axes3DA > 0.02) {
    drawAxes3D(g, cam, {
      xRange: [-half, half],
      yRange: [-half, half],
      zRange: [0, 1.85],
      origin: [-half, -half, 0],
      ticks: 4,
      color: P.gloss,
      a: axes3DA * 0.85,
      st: 2.0,
      main: true,
    });
    const pZ = cam.project([-half, -half, 1.98]);
    if (pZ.visible && pZ.y > 100 && pZ.y < 850) {
      g.tex(`J(\\theta)`, pZ.x - 16, pZ.y, 26, 'formula', {color: P.coral, a: axes3DA, align: 'right'});
    }
  }

  const pXTip = cam.project([half + 0.16, -half, 0]);
  const pYTip = cam.project([-half, half + 0.16, 0]);
  if (pXTip.visible && pXTip.y <= 855) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, clampX(pXTip.x), Math.min(845, pXTip.y), 28, 'formula', {a: intro * 0.95});
  }
  if (pYTip.visible && pYTip.y <= 855) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, clampX(pYTip.x - mix(18, 0, tDive)), Math.min(845, pYTip.y), 28, 'formula', {a: intro * 0.95});
  }

  // --- 2. Projected Concentric Elliptical Contours on z = 0 Base Plane ---
  const baseContourA = Math.max(tProj, tDive);
  if (baseContourA > 0.005) {
    BOWL_SLICE_LEVELS.forEach((zLvl, idx) => {
      const frac = idx / (BOWL_SLICE_LEVELS.length - 1);
      const col = idx <= 1 ? P.gold : idx <= 3 ? P.lightCyan : P.cyan;
      const ringA = baseContourA * mix(0.96, 0.65, frac * 0.5);
      drawCurve3D(g, cam, bowlEllipse3D(zLvl, 0.004, 72), col, {
        st: mix(2.4, 3.2, tDive),
        a: ringA,
        glow: idx <= 1 ? 12 : 8,
        main: true,
      });
    });
  }

  // --- 3. 3D Painter-Sorted Translucent Convex Bowl ---
  const bowlVis = Math.max(intro * 0.45, tBowl) * (1 - ease((tDive - 0.05) / 0.42));
  if (bowlVis > 0.01) {
    const surfaces: Surface3DSpec[] = [
      {
        fn: (r: number, th: number) => {
          const z = 1.62 * r * r;
          return bowlEllipsePt3D(Math.max(0.0001, z), th, z);
        },
        uRange: [0.04, 1.0],
        vRange: [0, Math.PI * 2],
        opts: {
          nu: 14,
          nv: 40,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.72,
          a: bowlVis * 0.56,
          shadeStrength: 0.48,
          yMaxScreen: 860,
          main: true,
        },
      },
    ];

    if (tSlice > 0.02) {
      const discLevels = [BOWL_SLICE_LEVELS[5], BOWL_SLICE_LEVELS[3], BOWL_SLICE_LEVELS[1]];
      discLevels.forEach((zLvl, dIdx) => {
        const dA = ease((tSlice - dIdx * 0.22) / 0.42) * bowlVis;
        if (dA <= 0.01) return;
        surfaces.push({
          fn: (u: number, v: number) => [u, v, zLvl],
          uRange: [-1.85, 1.85],
          vRange: [-1.85, 1.85],
          opts: {
            nu: 6,
            nv: 6,
            color: dIdx === 2 ? P.gold : P.lightCyan,
            wireColor: dIdx === 2 ? P.gold : P.cyan,
            wireSt: 0.6,
            a: dA * 0.14,
            shadeStrength: 0.1,
            yMaxScreen: 860,
            main: false,
          },
        });
      });
    }

    drawSurfaces3D(g, cam, surfaces);

    if (tSlice > 0.01) {
      BOWL_SLICE_LEVELS.forEach((zLvl, revIdx) => {
        const idx = BOWL_SLICE_LEVELS.length - 1 - revIdx;
        const sA = ease((tSlice - idx * 0.12) / 0.28) * bowlVis;
        if (sA <= 0.01) return;
        const col = revIdx <= 1 ? P.gold : revIdx <= 3 ? P.lightCyan : P.cyan;
        drawCurve3D(g, cam, bowlEllipse3D(zLvl, zLvl, 64), col, {st: 3.0, a: sA, glow: 12, main: true});

        if (tProj > 0.02 && (revIdx === 1 || revIdx === 3 || revIdx === 5)) {
          const dropA = tProj * sA * 0.72;
          for (const ang of [0.2, Math.PI * 0.55, Math.PI * 1.15, Math.PI * 1.68]) {
            const pTop = cam.project(bowlEllipsePt3D(zLvl, ang, zLvl));
            const pBot = cam.project(bowlEllipsePt3D(zLvl, ang, mix(zLvl, 0.004, tProj)));
            if (pTop.visible && pBot.visible && pBot.y <= 855) {
              g.line([pTop.x, pTop.y, pBot.x, pBot.y], col, 1.6, dropA, false, false, true);
            }
          }
        }
      });
    }
  }

  // --- 4. Right-Side Cost Altitude Slice Ladder ---
  const ladX = 1485;
  const ladYTop = 240;
  const ladYBot = 720;
  const ladA = intro * 0.94;
  g.gradRect([ladX, ladYTop, 22, ladYBot - ladYTop], P.cyan, P.gold, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.4,
    a: ladA * 0.88,
    glow: 8,
    main: true,
  });
  g.tex(`J(\\theta)`, ladX + 11, ladYTop - 34, 26, 'formula', {color: P.coral, a: ladA});
  safeText(g, 'High Cost', ladX + 42, ladYTop + 10, 20, 'gloss', {color: P.cyan, a: ladA * 0.92, align: 'left'});
  safeText(g, 'Minimum', ladX + 42, ladYBot - 8, 20, 'gloss', {color: P.gold, a: ladA * 0.95, align: 'left'});

  BOWL_SLICE_LEVELS.forEach((zLvl, idx) => {
    const frac = zLvl / 1.72;
    const ly = mix(ladYBot, ladYTop, frac);
    const col = idx <= 1 ? P.gold : idx <= 3 ? P.lightCyan : P.cyan;
    const tickA = Math.max(ladA * 0.45, ease((tSlice - (5 - idx) * 0.12) / 0.25));
    g.line([ladX - 18, ly, ladX + 34, ly], col, 2.4, tickA, false, true, false, idx <= 1 ? 10 : 6);
    g.dot(ladX - 18, ly, 4.0, col, tickA, false, 6);
  });

  // --- 5. Top-Down Equal-Cost Pair (A, B on same contour) & Radiant Global Minimum theta* ---
  if (tEq > 0.01) {
    const zEq = BOWL_SLICE_LEVELS[3];
    const pA = cam.project(bowlEllipsePt3D(zEq, 0.35, 0.006));
    const pB = cam.project(bowlEllipsePt3D(zEq, 2.55, 0.006));
    if (pA.visible && pB.visible) {
      drawGlowDot(g, pA.x, pA.y, 7.6, P.coral, {a: tEq, glow: 14});
      drawGlowDot(g, pB.x, pB.y, 7.6, P.coral, {a: tEq, glow: 14});
      g.tex(`A`, pA.x + 22, pA.y - 16, 26, 'formula', {color: P.coral, a: tEq});
      g.tex(`B`, pB.x - 24, pB.y - 16, 26, 'formula', {color: P.coral, a: tEq});
      g.tex(`J(\\theta_A) = J(\\theta_B)`, 1575, 470, 30, 'formula', {
        color: P.coral,
        a: tEq,
        write: on(b, 'equalCost', 44),
        glow: 8,
        align: 'left',
      });
      safeText(g, 'Equal Cost', 1575, 514, 20, 'gloss', {color: P.gloss, a: tEq * 0.9, align: 'left'});
    }
  }

  const pMin = cam.project([0, 0, 0.008]);
  if (pMin.visible) {
    const minA = Math.max(tProj * 0.45, tDive * 0.75, tMin);
    drawRing(g, pMin.x, pMin.y, 19, P.gold, {st: 2.4, a: minA * 0.92, glow: 14});
    drawGlowDot(g, pMin.x, pMin.y, 7.2, P.gold, {a: minA, glow: 16, main: true});
    if (tMin > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pMin.x + 34, pMin.y - 24, 34, 'formula', {a: tMin, glow: 12});
    }
  }
}

// ===========================================================================
// s06 · l02_26_orthogonal_steepest_descent (2311f) — 300gsm ARCHIVAL COTTON-PAPER PLATE #2!
// Museum-grade 300gsm cotton rag + watercolor washes + fountain-pen ink reproduction of
// Ma & Ng CS229 Notes §1.1 (p. 12) [0,50]x[0,50] orthogonal steepest-descent trajectory.
// Exact 1:1 square pixel aspect so every turn forms a mathematically exact 90.000° right angle!
// ===========================================================================
const S06_AX = createAxes2D({
  x0: 285,
  y0: 740,
  x1: 835, // exact 550px width
  y1: 190, // exact 550px height -> TRUE 1:1 Euclidean aspect for genuine 90° angles!
  xRange: [0, 50],
  yRange: [0, 50],
});

function drawRightAngleMarker(
  g: Stage,
  ox: number,
  oy: number,
  ux: number,
  uy: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  a: number,
): void {
  if (a <= 0.005) return;
  const p1: Point = [ox + ux * size, oy + uy * size];
  const p2: Point = [ox + (ux + vx) * size, oy + (uy + vy) * size];
  const p3: Point = [ox + vx * size, oy + vy * size];
  g.path([p1, p2, p3], color, 2.4, a, false, false);
}

function orthogonalSteepestDescent(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tStart = on(b, 'startPt', 42);
  const tStep = on(b, 'stepDesc', 210);
  const tNeg = on(b, 'negGrad', 52);
  const tOrtho = on(b, 'ortho90', 54);
  const tConv = on(b, 'converge', 64);

  // --- 300gsm Archival Cotton Rag Paper Sheet (84.2% wide, 84.7% tall <= 86%, bottom y = 848 <= 868) ---
  const px = 152;
  const py = 94;
  const pw = 1616;
  const ph = 754;
  g.paper([px, py, pw, ph], intro, 22926);

  // Archival top & bottom Cambridge/Princeton monograph booktabs rules
  g.booktabsRule(px + 54, px + pw - 54, py + 34, PAPER_INK.carbon, {a: intro * 0.82, t: intro, double: true, seed: 2601});
  g.booktabsRule(px + 54, px + pw - 54, py + ph - 44, PAPER_INK.faintRule, {a: intro * 0.72, t: intro, double: false, seed: 2602});

  // --- Left 1:1 Square [0, 50] x [0, 50] Exact Contour Plot ---
  const axA = intro * 0.96;
  const minPx = S06_AX.px(25);
  const minPy = S06_AX.py(25);

  // Crisp archival square frame & subtle sepia gridlines
  g.rect([S06_AX.x0, S06_AX.y1, 550, 550], PAPER_INK.faintRule, 1.3, axA * 0.72, true);
  for (const tk of [0, 10, 20, 30, 40, 50]) {
    const sx = S06_AX.px(tk);
    const sy = S06_AX.py(tk);
    if (tk > 0 && tk < 50) {
      g.line([sx, S06_AX.y0, sx, S06_AX.y1], PAPER_INK.faintRule, 0.8, axA * 0.22);
      g.line([S06_AX.x0, sy, S06_AX.x1, sy], PAPER_INK.faintRule, 0.8, axA * 0.22);
    }
    g.line([sx, S06_AX.y0, sx, S06_AX.y0 + 7], PAPER_INK.carbon, 1.6, axA * 0.9);
    g.text(String(tk), sx, S06_AX.y0 + 26, 20, 'number', {color: PAPER_INK.carbon, a: axA * 0.92});
    g.line([S06_AX.x0 - 7, sy, S06_AX.x0, sy], PAPER_INK.carbon, 1.6, axA * 0.9);
    g.text(String(tk), S06_AX.x0 - 16, sy, 20, 'number', {color: PAPER_INK.carbon, a: axA * 0.92, align: 'right'});
  }
  // Hand-drafted fountain-pen main axes along bottom & left edges
  g.inkLine([S06_AX.x0, S06_AX.y0, S06_AX.x1, S06_AX.y0], PAPER_INK.carbon, {st: 2.0, a: axA, t: intro, seed: 2610, wobble: 0.35});
  g.inkLine([S06_AX.x0, S06_AX.y0, S06_AX.x0, S06_AX.y1], PAPER_INK.carbon, {st: 2.0, a: axA, t: intro, seed: 2611, wobble: 0.35});
  g.tex(`\\theta_0`, S06_AX.x1 + 30, S06_AX.y0, 28, 'formula', {color: PAPER_INK.carbon, a: axA, ink: 'fountain'});
  g.tex(`\\theta_1`, S06_AX.x0, S06_AX.y1 - 28, 28, 'formula', {color: PAPER_INK.carbon, a: axA, ink: 'fountain'});

  // 9 Concentric Elliptical Contours in Deep Prussian Fountain Ink clipped cleanly inside [0, 50] x [0, 50]
  NOTES_CONTOUR_LEVELS.forEach((lvl, idx) => {
    const rawPts = notesContourPts(lvl, 96);
    let seg: Point[] = [];
    const flush = () => {
      if (seg.length >= 2) {
        g.path(seg, PAPER_INK.prussian, idx % 2 === 0 ? 2.0 : 1.35, axA * (idx < 3 ? 0.94 : 0.72), true);
      }
      seg = [];
    };
    for (const [u, v] of rawPts) {
      if (u >= 0 && u <= 50 && v >= 0 && v <= 50) {
        seg.push([S06_AX.px(u), S06_AX.py(v)]);
      } else {
        flush();
      }
    }
    flush();
  });

  // Center global minimum (25, 25) with warm gold watercolor halo
  if (tConv > 0.01) {
    g.watercolor([minPx - 30, minPy - 28, 60, 56], PAPER_INK.goldWash, {
      a: tConv * 0.55,
      t: tConv,
      style: 'wash',
      seed: 2615,
    });
  }
  drawRing(g, minPx, minPy, 9 + 2 * tConv, PAPER_INK.vermilion, {st: 2.2, a: axA * 0.92, glow: 0});
  g.dot(minPx, minPy, 4.4, PAPER_INK.vermilion, axA, false);
  if (tConv > 0.01) {
    g.tex(`\\theta^*`, minPx - 28, minPy + 22, 26, 'formula', {color: PAPER_INK.vermilion, a: tConv, ink: 'fountain'});
  }

  // Exact Steepest-Descent Segments from (48, 30) -> (25, 25) in Vermilion Ink + Crisp x-marks!
  const trajPts: Point[] = NOTES_GD_TRAJ.map(([u, v]) => [S06_AX.px(u), S06_AX.py(v)]);
  const trajProg = clamp(tStep * 0.78 + tConv * 0.22);
  const segCount = trajPts.length - 1;
  const totalSeg = trajProg * segCount;
  const trajAlpha = Math.max(tStart * 0.4, tStep);
  for (let i = 0; i < segCount; i++) {
    const segT = clamp(totalSeg - i);
    if (segT <= 0.002) break;
    g.inkLine([trajPts[i][0], trajPts[i][1], trajPts[i + 1][0], trajPts[i + 1][1]], PAPER_INK.vermilion, {
      st: 3.1,
      a: trajAlpha,
      t: segT,
      seed: 2620 + i,
      wobble: 0.4,
      wetTip: segT < 0.99,
      main: true,
    });
  }

  // Successive x-marks at every reached iterate ("straight segments joining successive x-marks")
  const reached = Math.floor(totalSeg);
  for (let i = 0; i <= reached; i++) {
    const [wx, wy] = trajPts[i];
    drawXMark(g, wx, wy, i === 0 ? 7.2 : 5.2, i === 0 ? PAPER_INK.carbon : PAPER_INK.vermilion, i === 0 ? 2.6 : 2.1, Math.max(tStart, tStep));
  }

  // Start (48, 30) callout cleanly positioned right of the frame (zero contour overlap!)
  const startPx = trajPts[0][0];
  const startPy = trajPts[0][1];
  if (tStart > 0.01) {
    drawRing(g, startPx, startPy, 13, PAPER_INK.carbon, {st: 2.0, a: tStart, glow: 0});
    g.watercolor([startPx + 24, startPy - 16, 152, 34], PAPER_INK.ochreWash, {
      a: tStart * 0.32,
      t: tStart,
      style: 'wash',
      seed: 2630,
    });
    safeText(g, 'Start (48, 30)', startPx + 32, startPy + 1, 21, 'number', {
      color: PAPER_INK.carbon,
      a: tStart,
      align: 'left',
      weight: 700,
    });
  }

  // Exact Tangent Lines & 90° Right-Angle Squares in Botanical Emerald Ink at waypoints 0, 1, 2
  const orthoA = Math.max(tNeg * 0.5, tOrtho);
  if (orthoA > 0.01) {
    for (const k of [0, 1, 2]) {
      const [u, v] = NOTES_GD_TRAJ[k];
      const [gu, gv] = notesGrad(u, v);
      const gLen = Math.hypot(gu, gv) || 1;
      const sx = -gu / gLen;
      const sy = gv / gLen;
      const tx = -sy;
      const ty = sx;
      const ox = S06_AX.px(u);
      const oy = S06_AX.py(v);
      const tHalf = k === 0 ? 64 : 46;
      g.line([ox - tx * tHalf, oy - ty * tHalf, ox + tx * tHalf, oy + ty * tHalf], PAPER_INK.sepia, 1.8, orthoA * 0.78, false, false, true);
      drawRightAngleMarker(g, ox, oy, sx, sy, tx, ty, k === 0 ? 15 : 12, PAPER_INK.emerald, orthoA * 0.96);
    }
  }

  // --- Right Column on Archival Cotton Paper (x: 1030..1695): Hero Orthogonality Proof & Watercolor Lens ---
  const rx = 1360;

  // Top fountain-pen orthogonality theorem backed by warm gold watercolor wash
  g.watercolor([1105, 162, 510, 74], PAPER_INK.goldWash, {
    a: intro * 0.34,
    t: intro,
    style: 'wash',
    seed: 2640,
  });
  g.tex(`-\\textcolor{${PAPER_INK.vermilion}}{\\nabla J(\\theta)} \\;\\perp\\; \\textcolor{${PAPER_INK.prussian}}{\\mathbf{t}_{\\text{contour}}}`,
    rx,
    198,
    40,
    'formula',
    {color: PAPER_INK.carbon, a: intro * 0.98, write: onAt(b, 20, 46), ink: 'fountain'},
  );
  g.booktabsRule(1060, 1660, 250, PAPER_INK.faintRule, {a: intro * 0.65, t: intro, double: false, seed: 2641});

  // Middle Magnified Orthogonality Sketch (y = 290..585) — hand-drafted fountain-pen & watercolor geometry!
  const lensCx = 1345;
  const lensCy = 426;
  const lensA = Math.max(intro * 0.48, tNeg);
  if (lensA > 0.01) {
    // Hand-inked Prussian contour curve passing through (lensCx, lensCy)
    const p0: Point = [lensCx - 180, lensCy - 52];
    const c1: Point = [lensCx - 65, lensCy - 36];
    const c2: Point = [lensCx + 65, lensCy + 28];
    const p1: Point = [lensCx + 180, lensCy + 124];
    g.inkBezier(p0, c1, c2, p1, PAPER_INK.prussian, {
      st: 3.4,
      a: lensA * 0.95,
      t: Math.max(0.45, lensA),
      seed: 2650,
      wobble: 0.45,
      main: true,
    });

    // Exact tangent at midpoint (175, 86) normalized
    const tNorm = Math.hypot(175, 86);
    const ux = 175 / tNorm;
    const uy = 86 / tNorm;
    // Exact inward perpendicular (-nabla J) pointing down-left
    const nx = -uy;
    const ny = ux;

    // Dashed fountain-pen tangent line
    g.inkLine([lensCx - ux * 175, lensCy - uy * 175, lensCx + ux * 175, lensCy + uy * 175], PAPER_INK.carbon, {
      st: 2.0,
      a: lensA * 0.78,
      t: 1,
      dashed: true,
      seed: 2651,
      wobble: 0.35,
    });

    // Soft emerald watercolor wash inside the 90° right-angle zone
    if (orthoA > 0.01) {
      g.watercolor([lensCx - 30, lensCy + 8, 62, 62], PAPER_INK.emeraldWash, {
        a: orthoA * 0.36,
        t: orthoA,
        style: 'wash',
        seed: 2652,
      });
    }

    // Bold vermilion fountain-pen steepest-descent arrow -nabla J(theta)
    const vecLen = 148 * Math.max(0.35, tNeg);
    g.inkLine([lensCx, lensCy, lensCx + nx * vecLen, lensCy + ny * vecLen], PAPER_INK.vermilion, {
      st: 3.8,
      a: lensA,
      t: Math.max(0.35, tNeg),
      arrow: true,
      seed: 2653,
      wobble: 0.4,
      main: true,
    });

    // Crisp emerald 90° right-angle square + bold 90° numeral
    if (orthoA > 0.01) {
      drawRightAngleMarker(g, lensCx, lensCy, nx, ny, ux, uy, 25, PAPER_INK.emerald, orthoA);
      safeText(g, '90°', lensCx + (nx + ux) * 48, lensCy + (ny + uy) * 48, 25, 'number', {
        color: PAPER_INK.emerald,
        a: orthoA,
        weight: 700,
      });
    }
    g.dot(lensCx, lensCy, 6.2, PAPER_INK.carbon, lensA);

    // Sparse 1–2 word English ink annotations cleanly in open cotton-paper margin
    safeText(g, 'Contour Tangent', lensCx + 150, lensCy - 52, 20, 'gloss', {color: PAPER_INK.sepia, a: lensA * 0.95});
    g.tex(`-\\nabla J(\\theta)`, lensCx + nx * vecLen - 22, lensCy + ny * vecLen + 14, 28, 'formula', {
      color: PAPER_INK.vermilion,
      a: lensA,
      align: 'right',
      ink: 'fountain',
    });
  }

  // Bottom minimal 3-item archival key with watercolor underlines (cleanly below text descenders)
  g.booktabsRule(1060, 1660, 600, PAPER_INK.faintRule, {a: intro * 0.55, t: intro, double: false, seed: 2660});
  const keyY0 = 636;

  g.watercolor([1072, keyY0 + 16, 200, 7], PAPER_INK.ochreWash, {a: Math.max(intro * 0.5, tStart) * 0.52, t: 1, style: 'underline', seed: 2661});
  safeText(g, 'Start (48, 30)', 1075, keyY0, 22, 'anchor', {
    color: PAPER_INK.carbon,
    a: Math.max(intro * 0.65, tStart),
    align: 'left',
    weight: 700,
  });

  g.watercolor([1072, keyY0 + 68, 224, 7], PAPER_INK.emeraldWash, {a: Math.max(intro * 0.4, orthoA) * 0.52, t: 1, style: 'underline', seed: 2662});
  safeText(g, '90° Orthogonal', 1075, keyY0 + 52, 22, 'anchor', {
    color: PAPER_INK.emerald,
    a: Math.max(intro * 0.55, orthoA),
    align: 'left',
    weight: 700,
  });

  g.watercolor([1072, keyY0 + 120, 222, 7], PAPER_INK.vermilionWash, {a: Math.max(intro * 0.4, tConv) * 0.52, t: 1, style: 'underline', seed: 2663});
  safeText(g, 'Unique Minimum', 1075, keyY0 + 104, 22, 'anchor', {
    color: PAPER_INK.vermilion,
    a: Math.max(intro * 0.55, orthoA * 0.75, tConv),
    align: 'left',
    weight: 700,
  });

  // Archival source citation bottom-right inside paper margin
  safeText(g, 'Ma & Ng, CS229 Notes §1.1', px + pw - 56, py + ph - 20, 19, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s07 · l02_27_portland_49_iterations (2622f)
// Synchronized Portland m=49 scatter plot (left) + (theta0, theta1) contour descent (right)
// ===========================================================================
const S07_DATA_AX = createAxes2D({
  x0: 145,
  y0: 765,
  x1: 935,
  y1: 215,
  xRange: [500, 4600],
  yRange: [0, 740],
});

const S07_PARAM_AX = createAxes2D({
  x0: 1110,
  y0: 765,
  x1: 1795,
  y1: 215,
  xRange: [-12, 132],
  yRange: [-0.02, 0.22],
});

function portland49Iterations(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tM49 = on(b, 'm49', 48);
  const tZero = on(b, 'initZero', 44);
  const tIter1 = on(b, 'focus', 64);
  const tIter234 = on(b, 'iter234', 140);
  const tConv = on(b, 'converged', 76);
  const tT0 = on(b, 'theta0Val', 44);
  const tT1 = on(b, 'theta1Val', 44);
  const tDelta = on(b, 'slopeDelta', 54);

  // Smooth continuous progression along PORTLAND_GD_PATH (0 -> 1 -> 4 -> 7)
  const stepF = tIter1 * 1.0 + tIter234 * 3.0 + tConv * 3.0;
  const [curT0, curT1] = portlandThetaAt(stepF);

  // --- Top Floating Unified Equation & Live Convergence Values (y = 76) ---
  const [eqLiveOut, eqFinalIn] = phaseSwap(on(b, 'theta0Val', 56, -40));
  if (eqLiveOut > 0.005) {
    g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.cyan}}{\\theta_1}\\,x`, 960, 76, 44, 'formula', {
      a: intro * eqLiveOut,
      write: onAt(b, 16, 44),
    });
  }
  if (eqFinalIn > 0.005) {
    g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{71.27} + \\textcolor{${P.cyan}}{0.1345}\\,x`, 960, 76, 46, 'formula', {
      a: eqFinalIn,
      write: 1,
      glow: 10,
    });
  }

  const readA = Math.max(intro * 0.65, tZero);
  safeText(g, `θ₀ = ${curT0.toFixed(2)}   ·   θ₁ = ${curT1.toFixed(4)}`, 960, 140, 24, 'number', {
    color: P.gold,
    a: readA * 0.94,
    font: 'mono',
    weight: 700,
  });

  // --- Left Stage: Real Portland m = 49 Housing Scatter & Rising Fit Line ---
  drawAxes2D(g, S07_DATA_AX, {
    a: intro * 0.94,
    xTicks: [1000, 2000, 3000, 4000],
    yTicks: [0, 200, 400, 600],
    xFmt: (v) => String(v),
    yFmt: (v) => `$${v}k`,
    gridAlpha: 0.11,
    main: true,
  });
  safeText(g, 'Living Area (ft²)', 935, 825, 20, 'gloss', {color: P.gloss, a: intro * 0.88, align: 'right'});
  safeText(g, 'Price ($1000s)', 162, 184, 20, 'gloss', {color: P.gloss, a: intro * 0.88, align: 'left'});
  g.tex(`m = 49`, 300, 250, 28, 'formula', {color: P.cyan, a: Math.max(intro * 0.45, tM49), glow: 6});

  const hypFn = (x: number) => curT0 + curT1 * x;

  const stemA = Math.max(tZero * 0.8, tIter1) * mix(0.65, 0.34, tConv);
  if (stemA > 0.01) {
    for (let i = 0; i < PORTLAND_49.length; i += 4) {
      const [area, , price] = PORTLAND_49[i];
      const sx = S07_DATA_AX.px(area);
      const sy = S07_DATA_AX.py(price);
      const hy = S07_DATA_AX.py(hypFn(area));
      g.line([sx, sy, sx, hy], P.coral, 1.5, stemA, false, false, true);
    }
  }

  PORTLAND_49.forEach(([area, , price], idx) => {
    const ptA = Math.max(intro * 0.6, ease((tM49 - (idx / 49) * 0.35) / 0.4));
    drawGlowDot(g, S07_DATA_AX.px(area), S07_DATA_AX.py(price), 4.6, P.cyan, {a: ptA * 0.94, glow: 6, coreRatio: 0.3});
  });

  drawCurve2D(g, S07_DATA_AX, hypFn, {
    color: P.green,
    st: 3.8,
    a: Math.max(intro * 0.5, tZero),
    glow: 12,
    main: true,
  });

  if (tDelta > 0.01) {
    const xA = 2000;
    const xB = 3000;
    const yA = PORTLAND_THETA1_OPT.theta0 + PORTLAND_THETA1_OPT.theta1 * xA;
    const yB = PORTLAND_THETA1_OPT.theta0 + PORTLAND_THETA1_OPT.theta1 * xB;
    const pxA = S07_DATA_AX.px(xA);
    const pyA = S07_DATA_AX.py(yA);
    const pxB = S07_DATA_AX.px(xB);
    const pyB = S07_DATA_AX.py(yB);
    g.line([pxA, pyA, pxB, pyA], P.gold, 2.4, tDelta, false, false, true, 8);
    g.line([pxB, pyA, pxB, pyB], P.gold, 2.6, tDelta, true, false, false, 10);
    safeText(g, '+100 ft² → +$13.45k', pxB - 12, pyA + 28, 21, 'number', {
      color: P.gold,
      a: tDelta,
      align: 'center',
      weight: 700,
    });
  }

  // --- Right Stage: Synchronized (theta0, theta1) Parameter Space & Contour Descent ---
  drawAxes2D(g, S07_PARAM_AX, {
    a: intro * 0.94,
    xTicks: [0, 40, 80, 120],
    yTicks: [0, 0.06, 0.12, 0.18],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(2),
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, S07_PARAM_AX.x1 + 38, S07_PARAM_AX.y0, 26, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.cyan}}{\\theta_1}`, S07_PARAM_AX.x0 - 28, S07_PARAM_AX.y1 - 10, 26, 'formula', {a: intro * 0.9});

  for (const lvl of [0.22, 0.46, 0.74, 1.04, 1.38]) {
    const cPts = portlandContour(lvl, 72)
      .filter(([t0, t1]) => t0 >= -10 && t0 <= 130 && t1 >= -0.015 && t1 <= 0.215)
      .map(([t0, t1]): Point => [S07_PARAM_AX.px(t0), S07_PARAM_AX.py(t1)]);
    if (cPts.length >= 2) {
      g.path(cPts, P.blue, 1.8, intro * 0.62, true);
    }
  }

  const pTraj: Point[] = PORTLAND_GD_PATH.map(([t0, t1]) => [S07_PARAM_AX.px(t0), S07_PARAM_AX.py(t1)]);
  const trajFrac = stepF / (PORTLAND_GD_PATH.length - 1);
  drawPolylineProgress(g, pTraj, trajFrac, P.gold, 3.2, Math.max(tZero * 0.5, tIter1), 10, true);

  const curPx = S07_PARAM_AX.px(curT0);
  const curPy = S07_PARAM_AX.py(curT1);
  drawGlowDot(g, curPx, curPy, 7.6, P.gold, {a: Math.max(intro * 0.55, tZero), glow: 14, main: true});
  drawRing(g, curPx, curPy, 14, P.gold, {st: 2.0, a: Math.max(tZero, tConv) * 0.85, glow: 10});

  if (tT0 > 0.02 || tT1 > 0.02) {
    const pA = Math.max(tT0, tT1);
    drawProbe2D(g, S07_PARAM_AX, PORTLAND_THETA1_OPT.theta0, PORTLAND_THETA1_OPT.theta1, {
      a: pA * 0.9,
      vProgress: tT0,
      hProgress: tT1,
      color: P.gold,
      glow: 10,
    });
    safeText(g, '(71.27, 0.1345)', S07_PARAM_AX.px(71.27) + 18, S07_PARAM_AX.py(0.1345) - 24, 21, 'number', {
      color: P.gold,
      a: pA,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s08 · l02_28_two_feature_fitted_plane (2641f) — 3D CINEMA STAGE!
// 3D 2-feature Portland plane (x1=Area, x2=Bedrooms, y=Price) -> theta2 = -8.738 negative slope ->
// Constant-area x1=2000 slice in vivid coral + right-hand zoomed 2D profile & 2-vs-5 room floor-plans
// ===========================================================================
const S08_SLICE_AX = createAxes2D({
  x0: 1295,
  y0: 460,
  x1: 1795,
  y1: 218,
  xRange: [0.8, 5.2],
  yRange: [305, 385],
});

function twoFeatureFittedPlane(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFit = on(b, 'planeFit', 78);
  const tWeights = on(b, 'theta0', 56);
  const tFocus = on(b, 'focus', 52);
  const tHold = on(b, 'holdArea', 62);
  const tCramp = on(b, 'cramped', 56);
  const tNeg = on(b, 'negMarginal', 48);

  // --- Top Unified Fitted Plane Formula (y = 74): symbolic swaps cleanly into exact CS229 weights ---
  const [symOut, numIn] = phaseSwap(tWeights);
  if (symOut > 0.005) {
    g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.cyan}}{\\theta_1}\\,x_1 + \\textcolor{${P.coral}}{\\theta_2}\\,x_2`,
      960,
      74,
      44,
      'formula',
      {a: intro * symOut, write: onAt(b, 16, 44)},
    );
  }
  if (numIn > 0.005) {
    g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{89.60} + \\textcolor{${P.cyan}}{0.1392}\\,x_1 \\textcolor{${P.coral}}{- 8.738}\\,x_2`,
      960,
      74,
      44,
      'formula',
      {a: numIn, write: 1, glow: 10 * tFocus},
    );
  }

  // --- Left/Center 3D Perspective Stage (smooth one-way ease settling well before stableFrames[1]=2560!) ---
  const yaw = mix(-0.78, -0.44, ease(b.frame / 2250));
  const pitch = 0.38;
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.45,
    cx: 620,
    cy: 520,
    scale: 860,
    target: [0, 0, 0.56],
    lightDir: [0.42, -0.52, 0.74],
  });

  const areaToU = (a: number) => mix(-1.35, 1.35, (a - 800) / 3600);
  const bedsToV = (bd: number) => mix(-1.15, 1.15, (bd - 1) / 4);
  const priceToZ = (pr: number) => mix(0, 1.68, (pr - 80) / 640);
  const planePrice = (a: number, bd: number) =>
    PORTLAND_THETA2_OPT.theta0 + PORTLAND_THETA2_OPT.theta1 * a + PORTLAND_THETA2_OPT.theta2 * bd;

  drawGrid3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.15, 1.15],
    z: 0,
    stepX: 0.675,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.32,
    borderAlpha: intro * 0.82,
    st: 1.2,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.15, 1.15],
    zRange: [0, 1.72],
    origin: [-1.35, -1.15, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    st: 2.0,
    main: true,
  });

  const pU = cam.project([1.48, -1.18, 0]);
  const pV = cam.project([-1.42, 1.3, 0]);
  const pZ = cam.project([-1.35, -1.15, 1.86]);
  if (pU.visible) {
    g.tex(`x_1\\text{ (ft}^2\\text{)}`, Math.min(1140, pU.x + 12), Math.min(840, pU.y + 8), 23, 'formula', {
      color: P.cyan,
      a: intro * 0.92,
      align: 'left',
    });
  }
  if (pV.visible) {
    g.tex(`x_2\\text{ (beds)}`, Math.max(90, pV.x - 10), Math.min(840, pV.y + 8), 23, 'formula', {
      color: P.coral,
      a: intro * 0.92,
      align: 'right',
    });
  }
  if (pZ.visible) {
    g.tex(`y`, pZ.x - 16, Math.max(135, pZ.y), 26, 'formula', {color: P.green, a: intro * 0.94, align: 'right'});
  }

  const uSlice = areaToU(2000);
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u: number, v: number) => {
        const a = mix(800, 4400, (u + 1.35) / 2.7);
        const bd = mix(1, 5, (v + 1.15) / 2.3);
        const zOpt = priceToZ(planePrice(a, bd));
        return [u, v, mix(0.08, zOpt, tFit)];
      },
      uRange: [-1.35, 1.35],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 16,
        nv: 14,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.85,
        a: intro * mix(0.32, 0.56, tFit),
        shadeStrength: 0.45,
        yMaxScreen: 860,
        main: true,
      },
    },
  ];
  if (tHold > 0.02) {
    surfaces.push({
      fn: (v: number, s: number) => [uSlice, v, s],
      uRange: [-1.15, 1.15],
      vRange: [0.02, 1.25],
      opts: {
        nu: 6,
        nv: 6,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.7,
        a: tHold * 0.16,
        shadeStrength: 0.1,
        yMaxScreen: 860,
        main: false,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  PORTLAND_49.forEach(([area, beds, price]) => {
    const u = areaToU(area);
    const v = bedsToV(beds);
    const zPt = priceToZ(price);
    const zPl = mix(0.08, priceToZ(planePrice(area, beds)), tFit);
    const pPt = cam.project([u, v, zPt]);
    const pPl = cam.project([u, v, zPl]);
    if (pPt.visible && pPl.visible && pPt.y <= 855 && pPl.y <= 855) {
      g.line([pPt.x, pPt.y, pPl.x, pPl.y], P.coral, 1.2, intro * 0.36);
      drawGlowDot(g, pPt.x, pPt.y, 4.2, P.green, {a: intro * 0.9, glow: 6, coreRatio: 0.25});
    }
  });

  if (tHold > 0.01) {
    const slicePts: Vec3[] = [];
    for (let k = 0; k <= 20; k++) {
      const bd = mix(1, 5, k / 20);
      slicePts.push([uSlice, bedsToV(bd), priceToZ(planePrice(2000, bd)) + 0.012]);
    }
    drawCurve3D(g, cam, slicePts, P.coral, {st: 4.4, a: tHold, glow: 14, main: true});
    const pEnd = cam.project(slicePts[slicePts.length - 1]);
    if (pEnd.visible) {
      drawGlowDot(g, pEnd.x, pEnd.y, 6.4, P.coral, {a: tHold, glow: 14});
    }
  }

  // --- Right Column (x: 1250..1825): Zoomed 2D Negative-Slope Slice + Architectural Floor-Plan Blueprints ---
  const rightA = Math.max(intro * 0.42, tFocus);

  drawAxes2D(g, S08_SLICE_AX, {
    a: rightA * 0.94,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [320, 350, 380],
    xFmt: (v) => String(v),
    yFmt: (v) => `$${v}k`,
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Area = 2000 ft²', 1545, 184, 21, 'anchor', {
    color: P.coral,
    a: rightA * 0.95,
    weight: 700,
  });
  const sliceFn2D = (bd: number) => planePrice(2000, bd);
  drawCurve2D(g, S08_SLICE_AX, sliceFn2D, {
    color: P.coral,
    st: 3.8,
    a: rightA,
    t: Math.max(0.25, tFocus),
    glow: 12,
    main: true,
  });
  for (let bd = 1; bd <= 5; bd++) {
    drawGlowDot(g, S08_SLICE_AX.px(bd), S08_SLICE_AX.py(sliceFn2D(bd)), 5.4, P.coral, {a: rightA * tFocus, glow: 10});
  }
  if (tFocus > 0.05) {
    g.tex(`\\textcolor{${P.coral}}{\\theta_2 = -8.738}`, 1680, 268, 28, 'formula', {a: tFocus, glow: 8});
    safeText(g, 'Bedrooms', 1545, 524, 20, 'gloss', {color: P.gloss, a: rightA * 0.9});
  }

  // Bottom-Right (y = 580..835): Identical 2000 ft² Architectural Floor-Plan Blueprints (2 Spacious vs 5 Cramped)
  const fpA = Math.max(tHold * 0.55, tCramp);
  if (fpA > 0.01) {
    const bpW = 224;
    const bpH = 152;
    const bpY = 586;

    const lx = 1280;
    g.rect([lx, bpY, bpW, bpH], P.cyan, 2.4, fpA * 0.92, true, false, 8);
    g.line([lx + bpW * 0.52, bpY, lx + bpW * 0.52, bpY + bpH], P.lightCyan, 1.8, fpA * 0.85);
    safeText(g, '2 Bedrooms', lx + bpW * 0.5, bpY + bpH + 28, 20, 'number', {color: P.cyan, a: fpA, weight: 700});
    safeText(g, 'Spacious', lx + bpW * 0.5, bpY + bpH + 54, 20, 'gloss', {color: P.gloss, a: fpA * 0.9});

    const rx = 1568;
    g.rect([rx, bpY, bpW, bpH], P.coral, 2.4, fpA * 0.95, true, false, 10 * tNeg);
    g.line([rx + bpW * 0.34, bpY, rx + bpW * 0.34, bpY + bpH], P.coral, 1.6, fpA * 0.85);
    g.line([rx + bpW * 0.67, bpY, rx + bpW * 0.67, bpY + bpH], P.coral, 1.6, fpA * 0.85);
    g.line([rx, bpY + bpH * 0.5, rx + bpW * 0.67, bpY + bpH * 0.5], P.coral, 1.6, fpA * 0.85);
    safeText(g, '5 Bedrooms', rx + bpW * 0.5, bpY + bpH + 28, 20, 'number', {color: P.coral, a: fpA, weight: 700});
    safeText(g, 'Cramped', rx + bpW * 0.5, bpY + bpH + 54, 20, 'gloss', {color: P.coral, a: fpA * 0.92});

    safeText(g, '=', 1536, bpY + bpH * 0.5, 28, 'number', {color: P.gold, a: fpA * 0.9, weight: 700});
  }
}

// ===========================================================================
// s09 · l02_29_alpha_overshoot_divergence (2280f) — 3D + 2D CINEMA TRIPTYCH!
// Three side-by-side 3D parabolic bowls (top) + synchronized J(theta) curves (bottom)
// ===========================================================================
function drawMiniBowl3D(
  g: Stage,
  cx: number,
  cy: number,
  seq: readonly number[],
  progress: number,
  color: string,
  a: number,
  yawOffset: number,
  glowHead = 14,
): void {
  if (a <= 0.005) return;
  const cam = makeCam3D({
    yaw: -0.58 + yawOffset,
    pitch: 0.36,
    dist: 5.2,
    cx,
    cy,
    scale: 530,
    target: [0, 0, 0.58],
    lightDir: [0.4, -0.5, 0.76],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.725,
    stepY: 0.525,
    color: P.axis,
    borderColor: color,
    a: a * 0.18,
    borderAlpha: a * 0.45,
    st: 1.0,
    main: true,
  });

  drawSurfaces3D(g, cam, [
    {
      fn: (u: number, v: number) => {
        const z = 0.5 * u * u + 0.35 * v * v;
        return z <= 1.55 ? [u, v, z] : [Number.NaN, Number.NaN, Number.NaN];
      },
      uRange: [-1.55, 1.55],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 14,
        nv: 10,
        color,
        wireColor: color,
        wireSt: 0.65,
        a: a * 0.34,
        shadeStrength: 0.45,
        yMaxScreen: 495,
        main: true,
      },
    },
  ]);

  const slicePts: Vec3[] = [];
  for (let i = 0; i <= 36; i++) {
    const w = mix(-1.5, 1.5, i / 36);
    slicePts.push([w, 0, 0.5 * w * w]);
  }
  drawCurve3D(g, cam, slicePts, color, {st: 2.6, a: a * 0.9, glow: 8, main: true});

  const pMin = cam.project([0, 0, 0.01]);
  if (pMin.visible) {
    drawGlowDot(g, pMin.x, pMin.y, 4.4, P.gold, {a: a * 0.88, glow: 8});
  }

  const traj2D: Point[] = [];
  for (const wRaw of seq) {
    const w = Math.max(-1.62, Math.min(1.62, wRaw));
    const pr = cam.project([w, 0, Math.min(1.65, 0.5 * w * w) + 0.02]);
    if (pr.visible) traj2D.push([pr.x, Math.max(125, Math.min(488, pr.y))]);
  }
  const tip = drawPolylineProgress(g, traj2D, progress, P.white, 2.6, a * 0.95, 8, true);
  const reached = Math.floor(clamp(progress) * (traj2D.length - 1));
  for (let i = 0; i <= reached; i++) {
    drawGlowDot(g, traj2D[i][0], traj2D[i][1], 4.6, color, {a, glow: 8});
  }
  if (tip && progress > 0.01) {
    drawGlowDot(g, tip[0], tip[1], 7.4, color, {a, glow: glowHead, main: true});
    drawRing(g, tip[0], tip[1], 13, P.white, {st: 1.8, a: a * 0.85, glow: 8});
  }
}

function alphaOvershootDivergence(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSmall = on(b, 'tooSmall', 120);
  const tRight = on(b, 'justRight', 110);
  const tLarge = on(b, 'tooLarge', 135);
  const tDiv = on(b, 'diverge', 64);
  const tAlarm = on(b, 'alarm', 44);

  g.tex(`\\textcolor{${P.gold}}{\\theta} := \\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.cyan}}{\\alpha}\\,\\nabla J(\\theta)`, 960, 68, 40, 'formula', {
    a: intro * 0.95,
    write: onAt(b, 16, 44),
  });

  const cols = [
    {
      cx: 350,
      color: P.cyan,
      seq: ALPHA_SMALL_W,
      prog: clamp(0.12 + tSmall * 0.88),
      focus: intro * mix(0.65, 1.0, on(b, 'tooSmall', 36)) * mix(1.0, 0.74, on(b, 'justRight', 36)),
      texHead: `\\textcolor{${P.cyan}}{\\alpha}\\text{ too small}`,
      yMax: 1.2,
    },
    {
      cx: 960,
      color: P.green,
      seq: ALPHA_RIGHT_W,
      prog: clamp(0.08 + tRight * 0.92),
      focus: intro * mix(0.65, 1.0, on(b, 'justRight', 36)) * mix(1.0, 0.8, on(b, 'tooLarge', 36)),
      texHead: `\\textcolor{${P.green}}{\\alpha}\\text{ well tuned}`,
      yMax: 1.2,
    },
    {
      cx: 1570,
      color: P.coral,
      seq: ALPHA_LARGE_W,
      prog: clamp(0.08 + tLarge * 0.92),
      focus: intro * mix(0.65, 1.0, on(b, 'tooLarge', 36)),
      texHead: `\\textcolor{${P.coral}}{\\alpha}\\text{ too large}`,
      yMax: 1.65,
    },
  ] as const;

  g.line([655, 130, 655, 835], P.axis, 1.1, intro * 0.3, false, false, true);
  g.line([1265, 130, 1265, 835], P.axis, 1.1, intro * 0.3, false, false, true);

  // Smooth one-way ease settling well before stableFrames[1]=2210 (zero shimmer!)
  const yawDrift = 0.22 * ease(b.frame / 1950);

  cols.forEach((col, cIdx) => {
    const ca = col.focus;
    g.tex(col.texHead, col.cx, 138, 30, 'formula', {a: ca});

    drawMiniBowl3D(g, col.cx, 336, col.seq, col.prog, col.color, ca, yawDrift + cIdx * 0.08, cIdx === 2 ? 16 : 12);

    const ax = createAxes2D({
      x0: col.cx - 210,
      y0: 786,
      x1: col.cx + 210,
      y1: 548,
      xRange: [0, col.seq.length - 1],
      yRange: [0, col.yMax],
    });
    drawAxes2D(g, ax, {
      a: ca * 0.92,
      xTicks: [0, Math.floor((col.seq.length - 1) * 0.5), col.seq.length - 1],
      yTicks: [],
      gridAlpha: 0.1,
      main: true,
    });
    g.tex(`J(\\theta)`, ax.x0 + 22, ax.y1 - 8, 22, 'formula', {color: col.color, a: ca * 0.92, align: 'left'});
    safeText(g, 'Iterations', col.cx, ax.y0 + 54, 20, 'gloss', {color: P.gloss, a: ca * 0.85, align: 'center'});

    const curvePts: Point[] = [];
    const nPts = 64;
    const maxS = clamp(col.prog);
    for (let i = 0; i <= nPts; i++) {
      const f = (i / nPts) * maxS;
      const [, jVal] = sampleIterate(col.seq, f);
      const sx = ax.px(f * (col.seq.length - 1));
      const sy = ax.py(Math.min(col.yMax, jVal));
      curvePts.push([sx, Math.max(538, Math.min(812, sy))]);
    }
    if (curvePts.length >= 2) {
      g.path(curvePts, col.color, 3.6, ca, true, false, 12);
      const last = curvePts[curvePts.length - 1];
      drawGlowDot(g, last[0], last[1], 6.4, col.color, {a: ca, glow: 14});

      if (cIdx === 2 && tAlarm > 0.01) {
        drawRing(g, last[0], last[1], 17, P.coral, {st: 2.6, a: tAlarm * 0.95, glow: 16});
        drawRing(g, last[0], last[1], 27, P.coral, {st: 1.4, a: tAlarm * 0.55, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{J(\\theta) \\uparrow}`, ax.x0 + 130, 592, 30, 'formula', {
          a: Math.max(tDiv * 0.6, tAlarm),
          glow: 12,
        });
      }
    }
  });
}

// ===========================================================================
// s10 · l02_30_why_batch_name (2254f)
// 49 Portland house nodes bundled by glowing cyan brace -> 1 golden update gear -> 1 parameter step ->
// Dramatic zoom-out into million-scale starfield revealing the full-batch summation bottleneck!
// ===========================================================================
function whyBatchName(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEvery = on(b, 'everyStep', 48);
  const tSum = on(b, 'sumAll', 62);
  const tPack = on(b, 'pack49', 56);
  const tName = on(b, 'batchName', 44);
  const tEasy = on(b, 'easySmall', 44);
  const tScale = on(b, 'scaleMillion', 95);
  const tBot = on(b, 'bottleneck', 36);

  // --- Top Unified Vectorized BGD Formula (smooth cyan -> coral crossfade on sum when scaling 1M×) ---
  const [sumCyan, sumCoral] = crossfade(tScale);
  if (sumCyan > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} := \\textcolor{${P.gold}}{\\theta} + \\alpha\\,\\textcolor{${P.cyan}}{\\sum_{i=1}^{m}}\\bigl(y^{(i)} - h_\\theta(x^{(i)})\\bigr)\\,x^{(i)}`,
      960,
      82,
      44,
      'formula',
      {a: intro * sumCyan, write: onAt(b, 16, 44)},
    );
  }
  if (sumCoral > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} := \\textcolor{${P.gold}}{\\theta} + \\alpha\\,\\textcolor{${P.coral}}{\\sum_{i=1}^{m}}\\bigl(y^{(i)} - h_\\theta(x^{(i)})\\bigr)\\,x^{(i)}`,
      960,
      82,
      44,
      'formula',
      {a: intro * sumCoral, write: 1, glow: 12 * tBot},
    );
  }

  // --- Left/Center: 7x7 = 49 House Batch Grid -> Smooth Zoom-Out into Million-Scale Starfield ---
  const gridCx = mix(420, 265, tScale);
  const gridCy = mix(492, 345, tScale);
  const cellSpan = mix(66, 21, tScale);
  const houseSz = mix(23, 8.5, tScale);
  const [c49Cyan, c49Coral] = crossfade(tScale * 0.65);

  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const hx = gridCx + (c - 3) * cellSpan;
      const hy = gridCy + (r - 3) * cellSpan;
      if (c49Cyan > 0.01) {
        drawHouseGlyph(g, hx, hy, houseSz, P.cyan, intro * c49Cyan * 0.92, 4, r === 0 || r === 6);
      }
      if (c49Coral > 0.01) {
        drawHouseGlyph(g, hx, hy, houseSz, P.coral, intro * c49Coral * 0.92, 4, r === 0 || r === 6);
      }
    }
  }

  if (tScale > 0.01) {
    for (let i = 0; i < MILLION_STARS.length; i++) {
      const [rx, ry, sz, ph] = MILLION_STARS[i];
      const targetX = mix(125, 900, rx);
      const targetY = mix(220, 770, ry);
      const sx = mix(gridCx, targetX, ease(tScale));
      const sy = mix(gridCy, targetY, ease(tScale));
      const brightness = 0.62 + 0.38 * Math.sin(ph);
      const col = i % 3 === 0 ? P.coral : i % 3 === 1 ? P.orange : P.lightCyan;
      g.dot(sx, sy, sz * tScale, col, tScale * brightness * 0.9, i === 0 || i === MILLION_STARS.length - 1, i % 9 === 0 ? 6 : 0);
    }
  }

  // Glowing Architectural Curly Brace bundling the entire dataset into 1 Full Batch
  const braceX = mix(665, 922, tScale);
  const braceY0 = mix(260, 214, tScale);
  const braceY1 = mix(724, 774, tScale);
  const braceA = Math.max(intro * 0.5, tPack);
  const [bCyan, bCoral] = crossfade(tScale);
  if (bCyan > 0.01) drawCurlyBraceV(g, braceX, braceY0, braceY1, 1, P.cyan, braceA * bCyan, 12, true);
  if (bCoral > 0.01) drawCurlyBraceV(g, braceX, braceY0, braceY1, 1, P.coral, braceA * bCoral, 14, true);

  // Batch size label above dataset (phaseSwap m = 49 -> m ≈ 49,000,000+)
  const [m49Out, mMilIn] = phaseSwap(tScale);
  if (m49Out > 0.005) {
    g.tex(`\\text{Full Batch: } m = 49`, 420, 206, 30, 'formula', {
      color: P.cyan,
      a: Math.max(intro * 0.7, tName) * m49Out,
    });
  }
  if (mMilIn > 0.005) {
    g.tex(`m \\approx 49{,}000{,}000+`, 515, 186, 34, 'formula', {color: P.coral, a: mMilIn, glow: 10});
  }

  // --- Center-Right: Single Summation Funnel -> 1 Golden Update Gear -> 1 Parameter Step ---
  const gearX = 1235;
  const gearY = 492;
  const flowStart = braceX + 44;

  const flowA = Math.max(intro * 0.45, tEvery * 0.75, tSum);
  for (let k = -2; k <= 2; k++) {
    const ySrc = mix(braceY0 + 36, braceY1 - 36, (k + 2) / 4);
    if (bCyan > 0.01) {
      g.bezier([flowStart, ySrc], [flowStart + 85, ySrc], [gearX - 130, gearY], [gearX - 78, gearY], P.cyan, {
        st: 2.2,
        a: flowA * bCyan * 0.82,
        t: Math.max(0.35, tSum),
        glow: 6,
        main: k === -2 || k === 2,
      });
    }
    if (bCoral > 0.01) {
      g.bezier([flowStart, ySrc], [flowStart + 85, ySrc], [gearX - 130, gearY], [gearX - 78, gearY], P.coral, {
        st: 2.8,
        a: flowA * bCoral * 0.92,
        t: 1,
        glow: 12,
        main: k === -2 || k === 2,
      });
    }
  }

  // Smooth gear rotation that decelerates cleanly under million-scale load (locked by stableFrames[1]=2210!)
  const gearAngle = ease(b.frame / 2120) * 6.4;
  const [gGold, gCoral] = crossfade(tBot * 0.78);
  if (gGold > 0.01) drawGear(g, gearX, gearY, 68, 52, 10, gearAngle, P.gold, intro * gGold, 14, true);
  if (gCoral > 0.01) drawGear(g, gearX, gearY, 68, 52, 10, gearAngle, P.coral, intro * gCoral, 16, true);
  g.tex(`\\sum`, gearX, gearY, 34, 'formula', {color: P.white, a: intro * 0.95});

  // Output Shaft driving exactly ONE parameter step
  const trackX0 = 1435;
  const trackX1 = 1775;
  const stepPulse = ease(clamp(tSum * 0.7 + tEasy * 0.3));
  g.line([gearX + 76, gearY, trackX0 - 16, gearY], P.gold, 3.0, flowA * 0.9, true, true, false, 10);
  g.line([trackX0, gearY, trackX1, gearY], P.axis, 2.4, intro * 0.75, true, true);

  const curDotX = mix(trackX0 + 48, trackX0 + 225, stepPulse);
  g.line([trackX0 + 48, gearY, curDotX, gearY], P.green, 4.0, flowA, false, true, false, 12);
  drawGlowDot(g, trackX0 + 48, gearY, 6.4, P.gloss, {a: intro * 0.85, glow: 6});
  drawGlowDot(g, curDotX, gearY, 8.2, P.green, {a: intro, glow: 14, main: true});

  g.tex(`\\theta^{(t)}`, trackX0 + 48, gearY + 42, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`\\theta^{(t+1)}`, trackX0 + 225, gearY + 42, 26, 'formula', {color: P.green, a: flowA});
  safeText(g, '1 Step', (trackX0 + trackX1) * 0.5, gearY - 46, 22, 'anchor', {
    color: P.gold,
    a: flowA * 0.96,
    weight: 700,
  });

  // Crisp double concentric bottleneck ring when 1M× hits (0 idle shimmer!)
  const botVis = Math.max(tScale * 0.88, tBot);
  if (botVis > 0.01) {
    drawRing(g, gearX, gearY, 86, P.coral, {st: 2.6, a: botVis * 0.92, glow: 16});
    drawRing(g, gearX, gearY, 98, P.coral, {st: 1.4, a: botVis * 0.48, glow: 10});
    g.tex(`\\textcolor{${P.coral}}{10^6\\times \\text{ Scan}}`, gearX, gearY + 126, 26, 'formula', {a: botVis, glow: 8});
  }
}

// ===========================================================================
// Act 3 Scene Registry
// ===========================================================================
const scenes: Record<string, Draw> = {
  l02_21_single_example_derivative_start: singleExampleDerivativeStart,
  l02_22_chain_rule_isolate_xj: chainRuleIsolateXj,
  l02_23_lms_widrow_hoff_rule: lmsWidrowHoffRule,
  l02_24_sum_over_m_examples: sumOverMExamples,
  l02_25_convex_bowl_to_contours: convexBowlToContours,
  l02_26_orthogonal_steepest_descent: orthogonalSteepestDescent,
  l02_27_portland_49_iterations: portland49Iterations,
  l02_28_two_feature_fitted_plane: twoFeatureFittedPlane,
  l02_29_alpha_overshoot_divergence: alphaOvershootDivergence,
  l02_30_why_batch_name: whyBatchName,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
