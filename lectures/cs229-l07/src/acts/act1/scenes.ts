// Stanford CS229 L07 · Act 1 (The Generalization Puzzle: Overfitting, Underfitting & Sampling Randomness)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters on canvas: pure geometric choreography, single-call colored g.tex, ultra-sparse EN labels.
//   2) ZERO jitter: 100% locked 2D camera (zero breatheCam), zero idle sine wobble -> 60-frame static-shimmer = 0.
//   3) Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen derivation plate on s09.
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CLASS_POINTS,
  DEG5_FITS,
  ISLAND_SPECS,
  LARGE_N_CLOUD,
  LINEAR_FITS,
  MASSIVE_S04_CLOUD,
  POP_LINEAR_FIT,
  QUAD_FITS,
  S02_SAMPLES,
  S1_PTS,
  S2_PTS,
  TRAINING_SETS,
  U_INTERP_D,
  U_NOISE_FLOOR,
  U_OPT_D,
  evalPoly,
  hStar,
  islandLoopPts,
  recoveryCoeffsAt,
  smoothBoundaryY,
  uBiasSq,
  uTestError,
  uTrainError,
  uVariance,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, zero jitter)
// ---------------------------------------------------------------------------

/** Draw a smooth function curve cleanly clipped to the axes vertical bounds [yMinClip, yMaxClip]. */
function drawClippedCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    steps = 110,
    color = P.gold,
    st = 3.2,
    a = 1,
    t = 1,
    glow = 10,
    dashed = false,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    main = true,
  }: {
    steps?: number;
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    xMin?: number;
    xMax?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.004) return;
  const xEnd = mix(xMin, xMax, u);
  const yTopLim = Math.max(54, ax.y1 - 8);
  const yBotLim = Math.min(864, ax.y0 + 8);

  let seg: Point[] = [];
  const flush = () => {
    if (seg.length >= 2) {
      g.path(seg, color, st, a, main, dashed, glow);
    }
    seg = [];
  };

  let prevX = xMin;
  let prevSy = ax.py(fn(xMin));
  let prevIn = prevSy >= yTopLim && prevSy <= yBotLim;
  if (prevIn) seg.push([ax.px(prevX), prevSy]);

  for (let i = 1; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sx = ax.px(xv);
    const sy = ax.py(fn(xv));
    const curIn = sy >= yTopLim && sy <= yBotLim;

    if (prevIn && curIn) {
      seg.push([sx, sy]);
    } else if (prevIn && !curIn) {
      const bound = sy < yTopLim ? yTopLim : yBotLim;
      const frac = Math.abs(sy - prevSy) > 1e-6 ? clamp((bound - prevSy) / (sy - prevSy)) : 0.5;
      seg.push([mix(ax.px(prevX), sx, frac), bound]);
      flush();
    } else if (!prevIn && curIn) {
      const bound = prevSy < yTopLim ? yTopLim : yBotLim;
      const frac = Math.abs(sy - prevSy) > 1e-6 ? clamp((bound - prevSy) / (sy - prevSy)) : 0.5;
      seg.push([mix(ax.px(prevX), sx, frac), bound]);
      seg.push([sx, sy]);
    }
    prevX = xv;
    prevSy = sy;
    prevIn = curIn;
  }
  flush();
}

/** Draw a translucent vertical shaded band between two curves yA(x) and yB(x). */
function drawCurveBand(
  g: Stage,
  ax: Axes2D,
  fnA: (x: number) => number,
  fnB: (x: number) => number,
  {
    steps = 56,
    fill = P.coral,
    fill2,
    a = 1,
    fillAlpha = 0.2,
    t = 1,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
  }: {
    steps?: number;
    fill?: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    t?: number;
    xMin?: number;
    xMax?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  const xEnd = mix(xMin, xMax, u);
  const yTopLim = Math.max(54, ax.y1);
  const yBotLim = Math.min(864, ax.y0);
  const topPts: Point[] = [];
  const botPts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sx = ax.px(xv);
    const syA = Math.max(yTopLim, Math.min(yBotLim, ax.py(fnA(xv))));
    const syB = Math.max(yTopLim, Math.min(yBotLim, ax.py(fnB(xv))));
    topPts.push([sx, syA]);
    botPts.push([sx, syB]);
  }
  botPts.reverse();
  g.poly([...topPts, ...botPts], {fill, fill2, a, fillAlpha, main: false});
}

/** Deterministic 3-panel triptych coordinates matching CS229 Notes Figs. 8.2-8.7. */
type BoxCoords = {x0: number; x1: number; y0: number; y1: number};
const TRIPTYCH_BOXES: readonly BoxCoords[] = [
  {x0: 112, x1: 592, y0: 765, y1: 315},
  {x0: 716, x1: 1196, y0: 765, y1: 315},
  {x0: 1320, x1: 1800, y0: 765, y1: 315},
];
const HERO_BOX: BoxCoords = {x0: 270, x1: 1650, y0: 775, y1: 215};

function lerpBox(a: BoxCoords, b: BoxCoords, t: number): BoxCoords {
  return {
    x0: mix(a.x0, b.x0, t),
    x1: mix(a.x1, b.x1, t),
    y0: mix(a.y0, b.y0, t),
    y1: mix(a.y1, b.y1, t),
  };
}

const SET_COLORS = [P.cyan, P.green, P.purple] as const;

// ===========================================================================
// s01 · s01_central_question (2882f)
// Luminous finite training cloud S -> golden generalization bridge -> unseen test starfield,
// branching cleanly into 4 minimalist geometric roadmap tracks (U-curve, Ridge, Double Descent, VC).
// ===========================================================================
function centralQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tCent = on(b, 'central', 44);
  const tFin = on(b, 'finite', 48);
  const tGen = on(b, 'generalize', 62);
  const tDep = on(b, 'deploy', 48);
  const tVis = on(b, 'visual', 68);
  const tBV = on(b, 'biasVar', 46);
  const tRidge = on(b, 'ridge', 46);
  const tDD = on(b, 'doubleDesc', 50);
  const tVC = on(b, 'vcTheory', 44);

  // Left training cloud S glides slightly left when the 4 roadmap tracks unfold
  const cloudCx = mix(340, 245, tVis);
  const cloudCy = 465;

  // Deterministic luminous finite sample cloud S (14 cyan points with subtle soft noise rings)
  const trainOffsets: readonly [number, number, number][] = [
    [-112, -88, 6.2], [-64, -124, 5.4], [-18, -68, 6.8], [46, -108, 5.8], [88, -52, 6.4],
    [-98, -8, 5.6], [-42, 16, 7.0], [18, -12, 6.0], [74, 24, 5.6], [-78, 86, 6.2],
    [-16, 102, 5.8], [42, 78, 6.6], [96, 84, 5.2], [-4, 42, 5.5],
  ];

  // Subtle dashed containment halo around finite training sample S
  const cloudA = Math.max(intro * 0.78, tCent);
  const haloPts: Point[] = [];
  for (let i = 0; i <= 56; i++) {
    const th = (i / 56) * Math.PI * 2;
    haloPts.push([cloudCx + Math.cos(th) * 150, cloudCy + Math.sin(th) * 182]);
  }
  g.path(haloPts, P.cyan, 1.8, cloudA * 0.42, true, true, 6);

  trainOffsets.forEach(([ox, oy, r], idx) => {
    const ptA = cloudA * ease((b.frame - idx * 5) / 28);
    if (ptA <= 0.005) return;
    const px = cloudCx + ox;
    const py = cloudCy + oy;
    if (tFin > 0.01 && idx % 3 === 0) {
      drawRing(g, px, py, r + 6.5, P.lightCyan, {st: 1.3, a: tFin * 0.42, glow: 4});
    }
    drawGlowDot(g, px, py, r, P.cyan, {a: ptA, glow: 10, main: true});
  });

  safeText(g, 'Train S', cloudCx, cloudCy + 216, 28, 'anchor', {
    color: P.cyan,
    a: cloudA * 0.96,
    weight: 700,
  });

  // --- Phase 1: Sweeping Golden Generalization Bridge -> Unseen Test Starfield ---
  // Smoothly fades completely away as the 4 lecture tracks blossom in Phase 2 (zero clutter!)
  const bridgeFade = 1 - ease(tVis * 1.35);
  const testCx = mix(1545, 1695, tVis);
  const testCy = 465;

  // Main sweeping golden generalization arch (Phase 1 hero)
  if (tGen > 0.005 && bridgeFade > 0.005) {
    const bA = tGen * bridgeFade;
    g.bezier(
      [cloudCx + 154, cloudCy - 10],
      [mix(cloudCx + 154, testCx - 160, 0.34), cloudCy - 210],
      [mix(cloudCx + 154, testCx - 160, 0.66), cloudCy - 210],
      [testCx - 160, testCy - 10],
      P.gold,
      {st: 4.0, a: bA * 0.96, t: tGen, arrow: true, glow: 16, main: true},
    );
    // Soft twin lower harmonic filament
    g.bezier(
      [cloudCx + 154, cloudCy + 12],
      [mix(cloudCx + 154, testCx - 160, 0.36), cloudCy + 165],
      [mix(cloudCx + 154, testCx - 160, 0.64), cloudCy + 165],
      [testCx - 160, testCy + 12],
      P.lightCyan,
      {st: 1.8, a: bA * 0.48, t: tGen, dashed: true, glow: 6, main: true},
    );

    const genLabelA = tGen * (1 - ease(tVis * 1.4));
    if (genLabelA > 0.005) {
      safeText(g, 'Generalization', 955, 265, 34, 'anchor', {
        color: P.gold,
        a: genLabelA * 0.98,
        weight: 700,
      });
      g.tex(`S \\;\\longrightarrow\\; (x, y) \\sim \\mathcal{D}`, 955, 535, 34, 'formula', {
        color: P.white,
        a: genLabelA * 0.9,
      });
    }
  }

  // Right Unseen Test Starfield (pure vector glowing stars & rings, fades cleanly to 0 as roadmap takes right stage)
  const testStarA = Math.max(tGen * 0.65, tDep) * bridgeFade;
  if (testStarA > 0.005) {
    const testOffsets: readonly [number, number, number][] = [
      [-105, -112, 4.2], [-42, -138, 5.2], [38, -118, 4.6], [102, -78, 5.6],
      [-122, -26, 4.8], [-54, -44, 5.8], [16, -34, 4.4], [88, -12, 5.0],
      [-94, 54, 5.2], [-28, 38, 6.0], [44, 52, 4.8], [112, 68, 4.4],
      [-64, 124, 4.6], [14, 118, 5.4], [78, 122, 4.2],
    ];
    const outerPts: Point[] = [];
    for (let i = 0; i <= 56; i++) {
      const th = (i / 56) * Math.PI * 2;
      outerPts.push([testCx + Math.cos(th) * 158, testCy + Math.sin(th) * 188]);
    }
    g.path(outerPts, P.gold, 1.8, testStarA * 0.45, true, true, 6);
    for (const [ox, oy, r] of testOffsets) {
      const sx = testCx + ox;
      const sy = testCy + oy;
      drawRing(g, sx, sy, r + 3.2, P.gold, {st: 1.5, a: testStarA * 0.72, glow: 6});
      g.dot(sx, sy, r * 0.52, P.white, testStarA * 0.85, false, 6);
    }
    safeText(g, 'Unseen Test', testCx, testCy + 216, 28, 'anchor', {
      color: P.gold,
      a: testStarA * 0.96,
      weight: 700,
    });
  }

  // --- Phase 2: Four Minimalist Glowing Geometric Roadmap Streams (x = 560..1760) ---
  if (tVis > 0.005) {
    const trackYs = [190, 380, 570, 760] as const;
    const trackCols = [P.gold, P.green, P.purple, P.cyan] as const;
    const trackTs = [
      Math.max(tVis * 0.55, tBV),
      Math.max(tVis * 0.35, tRidge),
      Math.max(tVis * 0.35, tDD),
      Math.max(tVis * 0.35, tVC),
    ] as const;
    const trackLabels = ['Bias-Variance', 'Ridge', 'Double Descent', 'VC Theory'] as const;

    // 4 graceful bezier ribbons fanning from Train S hub -> 4 miniature vector instruments
    const miniX0 = 930;
    const miniX1 = 1430;
    const labelX = 1485;

    for (let k = 0; k < 4; k++) {
      const ta = trackTs[k];
      if (ta <= 0.005) continue;
      const ty = trackYs[k];
      const col = trackCols[k];

      // Connecting luminous bezier filament from Train S
      g.bezier(
        [cloudCx + 150, cloudCy + (k - 1.5) * 34],
        [cloudCx + 365, cloudCy + (k - 1.5) * 65],
        [miniX0 - 205, ty],
        [miniX0 - 26, ty],
        col,
        {st: 2.6, a: ta * 0.88, t: ta, arrow: true, glow: 10, main: true},
      );

      // Clean minimalist axis baseline for each micro-plot (NO boxes!)
      const my0 = ty + 48;
      const my1 = ty - 52;
      g.line([miniX0, my0, miniX1, my0], P.axis, 1.5, ta * 0.65);
      g.line([miniX0, my0, miniX0, my1], P.axis, 1.5, ta * 0.65);

      if (k === 0) {
        // Track 1: U-shaped Bias-Variance curve
        const biasPts: Point[] = [];
        const varPts: Point[] = [];
        const uPts: Point[] = [];
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const sx = mix(miniX0 + 8, miniX1 - 8, u);
          const bVal = u < 0.45 ? Math.pow((0.45 - u) / 0.45, 2) * 0.72 : 0;
          const vVal = 0.05 + 0.68 * Math.pow(u, 2.3);
          const tot = Math.min(0.95, 0.1 + bVal + vVal);
          biasPts.push([sx, mix(my0, my1, bVal)]);
          varPts.push([sx, mix(my0, my1, vVal)]);
          uPts.push([sx, mix(my0, my1, tot)]);
        }
        g.path(biasPts, P.cyan, 2.0, ta * 0.78, false, true, 5);
        g.path(varPts, P.coral, 2.0, ta * 0.78, false, true, 5);
        g.path(uPts, P.gold, 3.2, ta, true, false, 12);
      } else if (k === 1) {
        // Track 2: Ridge eigenvalue shift spectrum (lambda_i -> lambda_i + rho)
        const eigs = [0.88, 0.64, 0.44, 0.26, 0.12, 0.04];
        eigs.forEach((ev, idx) => {
          const bx = mix(miniX0 + 42, miniX1 - 48, idx / (eigs.length - 1));
          const hBase = ev * 74;
          const hShift = 20 * ta;
          g.gradRect([bx - 16, my0 - hBase, 32, hBase], P.blue, P.cyan, {
            dir: 'y',
            line: P.cyan,
            st: 1.2,
            a: ta * 0.85,
            main: true,
          });
          g.gradRect([bx - 16, my0 - hBase - hShift, 32, hShift], P.green, P.lightCyan, {
            dir: 'y',
            line: P.green,
            st: 1.2,
            a: ta * 0.92,
            glow: 6,
          });
        });
      } else if (k === 2) {
        // Track 3: Double-descent twin-valley curve with interpolation peak
        const ddPts: Point[] = [];
        for (let i = 0; i <= 64; i++) {
          const u = i / 64;
          const sx = mix(miniX0 + 8, miniX1 - 8, u);
          let val: number;
          if (u < 0.5) {
            const r = u / 0.5;
            val = 0.22 + 0.55 * Math.pow((r - 0.36) / 0.5, 2) + 0.42 * Math.exp(-Math.pow((u - 0.5) / 0.06, 2));
          } else {
            val = 0.14 + 0.82 * Math.exp(-(u - 0.5) * 6.5);
          }
          ddPts.push([sx, mix(my0, my1, Math.min(0.96, val))]);
        }
        const xPeak = mix(miniX0 + 8, miniX1 - 8, 0.5);
        g.line([xPeak, my0, xPeak, my1], P.coral, 1.5, ta * 0.55, false, false, true);
        g.path(ddPts, P.purple, 3.2, ta, true, false, 12);
      } else {
        // Track 4: VC 2D linear separator shattering 3 points
        const mx = (miniX0 + miniX1) * 0.5;
        g.line([mx - 150, ty + 32, mx + 150, ty - 38], P.gold, 2.8, ta, false, true, false, 10);
        drawGlowDot(g, mx - 75, ty - 20, 6.5, P.cyan, {a: ta, glow: 8});
        drawGlowDot(g, mx + 15, ty - 34, 6.5, P.cyan, {a: ta, glow: 8});
        drawCross(g, mx + 65, ty + 20, 7.5, P.coral, {st: 2.8, a: ta, glow: 8});
        drawRing(g, mx - 75, ty - 20, 13, P.lightCyan, {st: 1.5, a: ta * 0.6});
        drawRing(g, mx + 15, ty - 34, 13, P.lightCyan, {st: 1.5, a: ta * 0.6});
      }

      safeText(g, trackLabels[k], labelX, ty, 26, 'anchor', {
        color: col,
        a: ta * 0.96,
        align: 'left',
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s02 · s02_true_quadratic_forward_model (2786f)
// Locked 2D axes (x in [0, 1], y in [0, 1.5]), golden true parabola h*(x),
// vertical translucent Gaussian bell envelopes, cyan observations + coral residuals.
// ===========================================================================
function trueQuadraticForwardModel(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFwd = on(b, 'forward', 48);
  const tHStar = on(b, 'hStar', 64);
  const tParams = on(b, 'params', 52);
  const tFocus = on(b, 'focus', 44);
  const tNoisy = on(b, 'noisy', 58);
  const tEqSwap = on(b, 'eqNoise', 54);
  const tGauss = on(b, 'gaussian', 48);
  const tTight = on(b, 'tightly', 42);
  const tFar = on(b, 'farther', 42);

  const ax = createAxes2D({
    x0: 270,
    x1: 1650,
    y0: 780,
    y1: 215,
    xRange: [0, 1],
    yRange: [0, 1.5],
  });

  // Clean locked 2D coordinate stage (aligned with Notes Fig. 8.1)
  const axA = Math.max(intro * 0.75, tFwd);
  drawAxes2D(g, ax, {
    a: axA,
    xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1.0],
    yTicks: [0, 0.5, 1.0, 1.5],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x', ax.x1 + 36, ax.y0, 28, 'formula', {color: P.gloss, a: axA * 0.9});
  g.tex('y', ax.x0, ax.y1 - 36, 28, 'formula', {color: P.gloss, a: axA * 0.9});

  // Top centered hero formula: strictly mutually exclusive phaseSwap between h*(x) & full noisy model!
  const [eq1A, eq2A] = phaseSwap(tEqSwap);
  if (tParams > 0.005 && eq1A > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{h^*(x)} = \\theta_0 + \\theta_1 x + \\theta_2 x^{2}`, 960, 118, 40, 'formula', {
      color: P.white,
      a: tParams * eq1A,
      write: tParams,
    });
  }
  const wEq2 = on(b, 'eqNoise', 56, 30);
  if (eq2A > 0.005 && wEq2 > 0.005) {
    g.tex(`y^{(i)} = \\textcolor{${P.gold}}{h^*(x^{(i)})} + \\textcolor{${P.coral}}{\\xi^{(i)}}, \\quad \\xi^{(i)} \\sim \\mathcal{N}(0, \\sigma^{2})`, 960, 118, 38, 'formula', {
      color: P.white,
      a: eq2A,
      write: wEq2,
    });
  }

  // Golden true underlying quadratic curve h*(x)
  // Softens gracefully into dashed golden hidden curve when "never get to see h* directly" arrives
  const [solidH, dashedH] = crossfade(tFocus);
  if (tHStar > 0.005) {
    if (solidH > 0.01) {
      drawClippedCurve(g, ax, hStar, {
        color: P.gold,
        st: 4.0,
        a: tHStar * solidH,
        t: tHStar,
        glow: 14,
        main: true,
      });
    }
    if (dashedH > 0.01) {
      drawClippedCurve(g, ax, hStar, {
        color: P.gold,
        st: 3.4,
        a: tHStar * dashedH * 0.85,
        t: 1,
        dashed: true,
        glow: 10,
        main: true,
      });
    }
    // Sparse label cleanly placed in open black space above the left shoulder (clear of all bells & points)
    const lblX = ax.px(0.24);
    const lblY = ax.py(1.30);
    const lblA = tHStar;
    safeText(g, 'Ground Truth', lblX - 8, lblY, 24, 'anchor', {
      color: P.gold,
      a: lblA * 0.94,
      align: 'right',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.gold}}{h^*(x)}`, lblX + 10, lblY, 27, 'formula', {
      a: lblA * 0.96,
      align: 'left',
    });
  }

  // Vertical translucent Gaussian noise bell envelopes at 5 anchor x locations
  const bellT = Math.max(tNoisy * 0.72, tGauss);
  if (bellT > 0.005) {
    const bellXs = [0.17, 0.36, 0.56, 0.76, 0.85];
    const sigma = 0.14;
    for (const bx of bellXs) {
      const sx0 = ax.px(bx);
      const mu = hStar(bx);
      const bellPts: Point[] = [];
      const steps = 36;
      for (let i = 0; i <= steps; i++) {
        const z = mix(-2.7, 2.7, i / steps);
        const yv = mu + z * sigma;
        const pdf = Math.exp(-0.5 * z * z);
        const sx = sx0 + pdf * 64 * bellT;
        const sy = Math.max(ax.y1, Math.min(ax.y0, ax.py(yv)));
        bellPts.push([sx, sy]);
      }
      const fillPoly: Point[] = [[sx0, bellPts[0][1]], ...bellPts, [sx0, bellPts[bellPts.length - 1][1]]];
      g.poly(fillPoly, {
        fill: P.coral,
        line: P.coral,
        st: 1.8,
        a: bellT * 0.82,
        fillAlpha: 0.22,
        main: false,
      });
    }
    safeText(g, 'Gaussian Noise', ax.px(0.85) + 12, ax.py(hStar(0.85) + 0.36), 23, 'anchor', {
      color: P.coral,
      a: bellT * 0.94,
      align: 'left',
      weight: 700,
    });
  }

  // Noisy cyan sample observations (x^(i), y^(i)) + coral vertical residual ticks xi^(i)
  if (tNoisy > 0.005) {
    S02_SAMPLES.forEach(([xv, yv], idx) => {
      const ptT = ease((b.frame - (cueFrame(b, 'noisy') + 40 + idx * 24)) / 36);
      if (ptT <= 0.005) return;
      const sx = ax.px(xv);
      const syTrue = ax.py(hStar(xv));
      const syObs = ax.py(yv);
      const syCur = mix(syTrue, syObs, ptT);

      // Coral vertical noise residual segment
      g.line([sx, syTrue, sx, syCur], P.coral, 2.4, ptT * 0.88, false, false, false, 6);
      drawGlowDot(g, sx, syCur, 7.2, P.cyan, {a: ptT, glow: 10, main: true});

      // Highlight tight point (idx === 2) on 'tightly' cue & stray outlier (idx === 5) on 'farther' cue
      if (idx === 2 && tTight > 0.005) {
        drawRing(g, sx, syObs, 16, P.green, {st: 2.6, a: tTight * 0.92, glow: 10});
      }
      if (idx === 5 && tFar > 0.005) {
        drawRing(g, sx, syObs, 18, P.coral, {st: 2.8, a: tFar * 0.95, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{\\xi^{(i)}}`, sx - 26, (syTrue + syObs) * 0.5, 26, 'formula', {
          a: tFar * 0.95,
          align: 'right',
        });
      }
    });
  }
}

// ===========================================================================
// s03 · s03_random_training_sets (2484f)
// Single fixed table smoothly expands into 3-panel triptych S^(1), S^(2), S^(3)
// fed from an arching population distribution D; right panel briefly shows pathological
// collapsed-input draw before recovering to a clean random draw.
// ===========================================================================
function randomTrainingSets(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tShift = on(b, 'shift', 74);
  const tPop = on(b, 'popDist', 50);
  const tS1 = on(b, 'sOne', 44);
  const tS2 = on(b, 'sTwo', 44);
  const tS3 = on(b, 'focus', 44);
  const tNever = on(b, 'neverMoves', 46);
  const tTerrStart = cueFrame(b, 'terrible');
  const tFreshStart = cueFrame(b, 'fresh');

  // Pathological collapse pulse in panel 2: rises smoothly at 'terrible', returns cleanly to 0 at 'fresh'
  const collapseIn = onAt(b, tTerrStart, 46);
  const collapseOut = onAt(b, tFreshStart - 40, 48);
  const collapseT = clamp(collapseIn * (1 - collapseOut));

  // Top Population Distribution D Arch (appears once mental shift begins)
  const popA = Math.max(tShift * 0.55, tPop);
  if (popA > 0.005) {
    // Graceful luminous bell arch representing population distribution D
    const archPts: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const sx = mix(420, 1500, u);
      const z = (u - 0.5) * 4.4;
      const sy = 210 - Math.exp(-0.5 * z * z) * 95;
      archPts.push([sx, sy]);
    }
    const archPoly: Point[] = [[420, 210], ...archPts, [1500, 210]];
    g.poly(archPoly, {fill: P.gold, fillAlpha: 0.14, a: popA, main: false});
    g.path(archPts, P.gold, 2.8, popA * 0.92, true, false, 10);
    g.tex(`\\mathcal{D}`, 960, 162, 36, 'formula', {color: P.gold, a: popA});

    // Three cascading draw arrows from D -> panels 0, 1, 2
    const dropTs = [tS1, tS2, tS3];
    for (let k = 0; k < 3; k++) {
      const dt = Math.max(tPop * 0.45, dropTs[k]);
      if (dt <= 0.005) continue;
      const targetX = (TRIPTYCH_BOXES[k].x0 + TRIPTYCH_BOXES[k].x1) * 0.5;
      g.bezier(
        [mix(720, 1200, k / 2), 212],
        [mix(720, 1200, k / 2), 258],
        [targetX, 248],
        [targetX, 286],
        SET_COLORS[k],
        {st: 2.2, a: dt * 0.84, t: dt, arrow: true, glow: 8},
      );
    }
  }

  // Panel 0 smoothly glides from centered single plot (HERO_BOX) -> left triptych slot!
  // Panels 1 & 2 fade smoothly in during the triptych expansion.
  const panelTs = [intro, tShift, tShift];
  const sampleTs = [Math.max(intro * 0.85, tS1), tS2, tS3];

  for (let k = 0; k < 3; k++) {
    const pA = panelTs[k];
    if (pA <= 0.005) continue;
    const box = k === 0 ? lerpBox(HERO_BOX, TRIPTYCH_BOXES[0], tShift) : TRIPTYCH_BOXES[k];
    const ax = createAxes2D({
      ...box,
      xRange: [0, 1],
      yRange: [0, 1.5],
    });

    drawAxes2D(g, ax, {
      a: pA * 0.92,
      xTicks: [0, 0.5, 1.0],
      yTicks: [0, 0.5, 1.0, 1.5],
      xFmt: (v) => v.toFixed(1),
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.1,
      main: true,
    });

    // Identical unmoving dashed golden true parabola h* in every panel
    const hGlow = mix(8, 18, tNever * (1 - collapseT * 0.5));
    drawClippedCurve(g, ax, hStar, {
      color: P.gold,
      st: mix(2.8, 3.6, tNever),
      a: pA * 0.88,
      dashed: true,
      glow: hGlow,
      main: true,
    });

    // Label S^(1), S^(2), S^(3) neatly below each x-axis (well above y=890!)
    const lblA = sampleTs[k] * tShift;
    if (lblA > 0.005) {
      g.tex(
        `\\textcolor{${SET_COLORS[k]}}{S^{(${k + 1})}}`,
        (box.x0 + box.x1) * 0.5,
        box.y0 + 62,
        30,
        'formula',
        {a: lblA},
      );
    }

    // Sample points dropping gently from top of panel into their random positions
    const stA = sampleTs[k];
    if (stA > 0.005) {
      const pts = TRAINING_SETS[k];
      pts.forEach(([xv, yv], idx) => {
        // On right panel during 'terrible' draw, all x collapse smoothly onto x = 0.50!
        const xUse = k === 2 ? mix(xv, 0.5, collapseT) : xv;
        const yUse = k === 2 ? mix(yv, hStar(0.5) + (idx - 2.5) * 0.06, collapseT) : yv;
        const dropOffset = k === 0 ? 0 : (1 - stA) * 85;
        const sx = ax.px(xUse);
        const sy = ax.py(yUse) - dropOffset;
        const col = k === 2 && collapseT > 0.5 ? P.coral : SET_COLORS[k];
        // Dual-layer color crossfade for panel 2 collapse (zero 1-frame color flip!)
        if (k === 2 && collapseT > 0.01) {
          const [aNorm, aWarn] = crossfade(collapseT);
          if (aNorm > 0.01) drawGlowDot(g, sx, sy, 6.8, SET_COLORS[2], {a: stA * aNorm, glow: 9});
          if (aWarn > 0.01) drawGlowDot(g, sx, sy, 6.8, P.coral, {a: stA * aWarn, glow: 12});
        } else {
          drawGlowDot(g, sx, sy, 6.8, col, {a: stA, glow: 9, main: true});
        }
      });

      // Coral warning ripple rings around the collapsed column in panel 2
      if (k === 2 && collapseT > 0.02) {
        const cxWarn = ax.px(0.5);
        const cyWarn = ax.py(hStar(0.5));
        drawRing(g, cxWarn, cyWarn, 44, P.coral, {st: 2.6, a: collapseT * 0.85, glow: 12});
        drawRing(g, cxWarn, cyWarn, 68, P.coral, {st: 1.5, a: collapseT * 0.45, glow: 8});
      }
    }
  }
}

// ===========================================================================
// s04 · s04_linear_underfitting_high_bias (2310f)
// Fits OLS straight lines across S^(1), S^(2), S^(3) with glowing structural residual bands,
// then smoothly merges into a wide hero plot where n -> 10,000+ & sigma -> 0 yet line stays rigid!
// ===========================================================================
function linearUnderfittingHighBias(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq = on(b, 'lineEq', 46);
  const tFit = on(b, 'fitThree', 56);
  const tRes = on(b, 'residuals', 52);
  const tMerge = on(b, 'massive', 76);
  const tNoNoise = on(b, 'noNoise', 68);
  const tHighBias = on(b, 'highBias', 44);
  const tUnderfit = on(b, 'underfit', 44);

  // Top centered formula: linear model class
  if (tEq > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{h_\\theta(x)} = \\theta_0 + \\theta_1 x`,
      960,
      118,
      40,
      'formula',
      {color: P.white, a: tEq, write: tEq},
    );
  }

  // Smooth merge: panels 0 & 2 fade out cleanly while panel 1 glides smoothly to HERO_BOX!
  const sideA = intro * (1 - ease(tMerge * 1.45));

  for (let k = 0; k < 3; k++) {
    const isHero = k === 1;
    const pA = isHero ? intro : sideA;
    if (pA <= 0.005) continue;

    const box = isHero ? lerpBox(TRIPTYCH_BOXES[1], HERO_BOX, tMerge) : TRIPTYCH_BOXES[k];
    const ax = createAxes2D({
      ...box,
      xRange: [0, 1],
      yRange: [0, 1.5],
    });

    drawAxes2D(g, ax, {
      a: pA * 0.92,
      xTicks: isHero && tMerge > 0.5 ? [0, 0.2, 0.4, 0.6, 0.8, 1.0] : [0, 0.5, 1.0],
      yTicks: [0, 0.5, 1.0, 1.5],
      xFmt: (v) => v.toFixed(1),
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.1,
      main: true,
    });

    // Smoothly interpolate linear coefficients from finite S^(2) fit -> population best linear fit as n grows
    const linCoeffs = isHero
      ? LINEAR_FITS[1].map((v, j) => mix(v, POP_LINEAR_FIT[j], tMerge))
      : LINEAR_FITS[k];
    const linFn = (x: number) => evalPoly(linCoeffs, x);

    // Translucent coral structural gap band between rigid straight line and true golden parabola arch
    const bandA = Math.max(tRes * 0.85, isHero ? tMerge * 0.95 : 0) * pA;
    if (bandA > 0.005) {
      drawCurveBand(g, ax, hStar, linFn, {
        fill: P.coral,
        a: bandA,
        fillAlpha: 0.22,
        t: Math.max(tRes, tMerge),
      });
    }

    // Golden dashed true parabola h*
    drawClippedCurve(g, ax, hStar, {
      color: P.gold,
      st: isHero ? mix(2.8, 3.8, tMerge) : 2.8,
      a: pA * 0.9,
      dashed: true,
      glow: 10,
      main: true,
    });

    // Coral straight line fit
    if (tFit > 0.005) {
      drawClippedCurve(g, ax, linFn, {
        color: P.coral,
        st: isHero ? mix(3.2, 4.2, tMerge) : 3.2,
        a: pA * tFit,
        t: tFit,
        glow: 12,
        main: true,
      });
    }

    // Original 6 training points & their vertical residual bars (fade softly as massive n takes over on hero)
    const origPtA = isHero ? pA * (1 - tMerge * 0.85) : pA;
    if (origPtA > 0.005) {
      for (const [xv, yv] of TRAINING_SETS[k]) {
        const sx = ax.px(xv);
        const syPt = ax.py(yv);
        const syFit = ax.py(linFn(xv));
        if (tRes > 0.005) {
          g.line([sx, syPt, sx, syFit], P.coral, 2.2, origPtA * tRes * 0.85);
        }
        drawGlowDot(g, sx, syPt, 6.2, SET_COLORS[k], {a: origPtA, glow: 8});
      }
    }

    // Triptych set labels S^(1), S^(2), S^(3) fade out smoothly during merge
    const setLblA = pA * (1 - ease(tMerge * 1.6));
    if (setLblA > 0.005) {
      g.tex(
        `\\textcolor{${SET_COLORS[k]}}{S^{(${k + 1})}}`,
        (box.x0 + box.x1) * 0.5,
        box.y0 + 62,
        28,
        'formula',
        {a: setLblA},
      );
    }

    // Hero massive-n noiseless sample cloud (n -> 10,000+, sigma -> 0)
    if (isHero && tMerge > 0.25) {
      const cloudT = ease((tMerge - 0.25) / 0.75);
      MASSIVE_S04_CLOUD.forEach(([xv, yNoisy], idx) => {
        const ptAppear = ease((cloudT * 1.25 - (idx / MASSIVE_S04_CLOUD.length) * 0.45) / 0.35);
        if (ptAppear <= 0.005) return;
        const yCur = mix(yNoisy, hStar(xv), tNoNoise);
        drawGlowDot(g, ax.px(xv), ax.py(yCur), 4.0, P.cyan, {
          a: ptAppear * 0.86,
          glow: 4,
          coreRatio: 0.25,
        });
      });

      // Clean live sample-size readout in upper right of hero plot
      const nDisplay = Math.round(mix(6, 10000, ease(cloudT)));
      const nLabel = nDisplay >= 9800 ? 'n = 10,000+' : `n = ${nDisplay}`;
      g.tex(
        tNoNoise > 0.5
          ? `\\textcolor{${P.cyan}}{n \\to \\infty}, \\; \\textcolor{${P.gold}}{\\sigma \\to 0}`
          : `\\textcolor{${P.cyan}}{${nLabel}}`,
        ax.x1 - 24,
        ax.y1 + 34,
        28,
        'formula',
        {a: cloudT * 0.95, align: 'right'},
      );
    }
  }

  // Sparse Pure-English labels
  if (tFit > 0.005 && tMerge < 0.8) {
    safeText(g, 'Linear Fit', 960, 255, 25, 'anchor', {
      color: P.coral,
      a: tFit * (1 - ease(tMerge * 1.5)) * 0.94,
      weight: 700,
    });
  }
  if (tHighBias > 0.005) {
    safeText(g, 'High Bias', 960, 542, 32, 'anchor', {
      color: P.coral,
      a: tHighBias * 0.98,
      weight: 700,
    });
  }
  if (tUnderfit > 0.005) {
    safeText(g, 'Underfitting', 960, 834, 28, 'anchor', {
      color: P.gold,
      a: tUnderfit * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s05 · s05_high_degree_overfitting_variance (2245f)
// Three panels morph straight lines into oscillating degree-5 Lagrange interpolants
// hitting EVERY training point with 0 training error, then superpose onto one central plot
// with a vertical golden probe at x0 = 0.81 exposing extreme opposite predictions!
// ===========================================================================
function highDegreeOverfittingVariance(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDeg = on(b, 'highDeg', 66);
  const tLag = on(b, 'lagrange', 48);
  const tZero = on(b, 'zeroErr', 44);
  const tThrash = on(b, 'thrash', 48);
  const tSuper = on(b, 'sameX', 76);
  const tSpike = on(b, 'spike', 48);

  // Top centered formula: 5th-degree polynomial (matching Notes Fig. 8.5 & Lecture 9th-deg reference)
  if (tDeg > 0.005) {
    g.tex(`h_\\theta(x) = \\sum_{j=0}^{5} \\theta_j x^{j}`, 960, 114, 38, 'formula', {
      color: P.white,
      a: tDeg,
      write: tDeg,
    });
  }

  // All 3 panels smoothly glide & superpose into the SAME centered HERO_BOX on 'sameX'!
  for (let k = 0; k < 3; k++) {
    const box = lerpBox(TRIPTYCH_BOXES[k], HERO_BOX, tSuper);
    const ax = createAxes2D({
      ...box,
      xRange: [0, 1],
      yRange: [0, 1.5],
    });

    // Only draw axes once once merged (panels 0 & 2 fade their duplicate axes cleanly!)
    const axAlpha = k === 1 ? intro * 0.94 : intro * 0.92 * (1 - ease(tSuper * 1.4));
    if (axAlpha > 0.005) {
      drawAxes2D(g, ax, {
        a: axAlpha,
        xTicks: k === 1 && tSuper > 0.5 ? [0, 0.2, 0.4, 0.6, 0.8, 1.0] : [0, 0.5, 1.0],
        yTicks: [0, 0.5, 1.0, 1.5],
        xFmt: (v) => v.toFixed(1),
        yFmt: (v) => v.toFixed(1),
        gridAlpha: 0.1,
        main: true,
      });
    }

    // Golden dashed true parabola h* (drawn once on merged stage)
    const hAlpha = k === 1 ? intro * 0.86 : intro * 0.86 * (1 - ease(tSuper * 1.4));
    if (hAlpha > 0.005) {
      drawClippedCurve(g, ax, hStar, {
        color: P.gold,
        st: 2.8,
        a: hAlpha,
        dashed: true,
        glow: 8,
      });
    }

    // Smoothly morph from rigid OLS line -> wild degree-5 Lagrange interpolant!
    const linC = LINEAR_FITS[k];
    const deg5C = DEG5_FITS[k];
    const curveFn = (x: number) => mix(evalPoly(linC, x), evalPoly(deg5C, x), tDeg);

    drawClippedCurve(g, ax, curveFn, {
      color: SET_COLORS[k],
      st: mix(3.2, 3.6, tThrash),
      a: intro * mix(0.96, 0.84, tSuper),
      glow: mix(10, 15, tThrash),
      main: true,
    });

    // Training dots with Lagrange interpolation zero-error rings (fade gently when curves superpose)
    const ptsA = intro * (1 - tSuper * 0.72);
    if (ptsA > 0.005) {
      for (const [xv, yv] of TRAINING_SETS[k]) {
        const sx = ax.px(xv);
        const sy = ax.py(yv);
        if (tLag > 0.005) {
          drawRing(g, sx, sy, 11.5, P.white, {st: 1.8, a: ptsA * tLag * 0.82, glow: 6});
        }
        drawGlowDot(g, sx, sy, 6.2, SET_COLORS[k], {a: ptsA, glow: 9});
      }
    }

    // Panel labels S^(1), S^(2), S^(3) fade cleanly during superposition
    const lblA = intro * (1 - ease(tSuper * 1.5));
    if (lblA > 0.005) {
      g.tex(
        `\\textcolor{${SET_COLORS[k]}}{S^{(${k + 1})}}`,
        (box.x0 + box.x1) * 0.5,
        box.y0 + 62,
        28,
        'formula',
        {a: lblA},
      );
    }
  }

  // Sparse triptych annotations (fade cleanly before superposition)
  const tripInfoA = 1 - ease(tSuper * 1.5);
  if (tDeg > 0.005 && tripInfoA > 0.005) {
    safeText(g, 'Degree 5 / 9', 352, 255, 25, 'anchor', {
      color: P.lightCyan,
      a: tDeg * tripInfoA * 0.94,
      weight: 700,
    });
  }
  if (tZero > 0.005 && tripInfoA > 0.005) {
    safeText(g, 'Zero Train Error', 1560, 255, 25, 'anchor', {
      color: P.green,
      a: tZero * tripInfoA * 0.96,
      weight: 700,
    });
  }

  // Superposed Hero Vertical Probe at x0 = 0.83: shows wild opposite predictions!
  if (tSuper > 0.35) {
    const probeT = ease((tSuper - 0.35) / 0.65);
    const heroAx = createAxes2D({...HERO_BOX, xRange: [0, 1], yRange: [0, 1.5]});
    const x0 = 0.82;
    const sx = heroAx.px(x0);
    const preds = DEG5_FITS.map((c) => Math.max(0.05, Math.min(1.45, evalPoly(c, x0))));
    const syMin = Math.min(...preds.map((y) => heroAx.py(y)));
    const syMax = Math.max(...preds.map((y) => heroAx.py(y)));

    // Golden vertical query line at x0
    g.line([sx, heroAx.y0, sx, mix(heroAx.y0, heroAx.y1 + 10, probeT)], P.gold, 2.6, probeT * 0.9, false, false, true, 10);
    g.tex(`\\textcolor{${P.gold}}{x_0}`, sx, heroAx.y0 + 52, 28, 'formula', {a: probeT});

    // Three diverging prediction dots along the vertical probe
    preds.forEach((yv, k) => {
      const sy = heroAx.py(yv);
      drawGlowDot(g, sx, sy, 8.5, SET_COLORS[k], {a: probeT, glow: 14, main: true});
      drawRing(g, sx, sy, 14, P.white, {st: 2.0, a: probeT * 0.78});
    });

    // High Variance spread bracket beside the vertical probe + clean unobstructed label above probe
    if (tSpike > 0.005) {
      drawBracket(g, sx + 28, syMin, syMax, 'right', {
        color: P.coral,
        st: 3.0,
        a: tSpike * 0.95,
        hook: 14,
        glow: 10,
      });
      safeText(g, 'High Variance', sx, heroAx.y1 - 24, 28, 'anchor', {
        color: P.coral,
        a: tSpike * 0.98,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s06 · s06_fitting_noise_not_signal (2994f)
// Split screen:
//   Left:  Degree-5 fit trained on S^(1) evaluated on fresh test set S^(2) -> massive coral error bars!
//   Right: Notes Fig. 8.6 large-n recovery: as n surges (6 -> 120), |theta_3|, |theta_4|, |theta_5| -> 0
//          and the 5th-degree polynomial snaps cleanly onto golden h*(x)!
// ===========================================================================
function fittingNoiseNotSignal(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tVar = on(b, 'variance', 44);
  const tOnS2 = on(b, 'onStwo', 58);
  const tErr = on(b, 'errors', 46);
  const tRight = on(b, 'focus', 56);
  const tZeroW = on(b, 'zeroWeights', 50);
  const tEnorm = on(b, 'enormous', 140);
  const tRecov = on(b, 'recover', 54);

  const leftAx = createAxes2D({
    x0: mix(310, 112, tRight),
    x1: mix(1610, 872, tRight),
    y0: 775,
    y1: 245,
    xRange: [0, 1],
    yRange: [0, 1.5],
  });
  const rightAx = createAxes2D({
    x0: 1052,
    x1: 1812,
    y0: 775,
    y1: 245,
    xRange: [0, 1],
    yRange: [0, 1.5],
  });

  // --- Left Stage: Overfit S^(1) curve tested on unseen S^(2) ---
  drawAxes2D(g, leftAx, {
    a: intro * 0.94,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 0.5, 1.0, 1.5],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Noise Fit', (leftAx.x0 + leftAx.x1) * 0.5, 185, 28, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.72, tVar) * 0.96,
    weight: 700,
  });

  // Hidden true h* (dashed gold)
  drawClippedCurve(g, leftAx, hStar, {
    color: P.gold,
    st: 2.6,
    a: intro * 0.72,
    dashed: true,
    glow: 6,
  });

  // Frozen oscillating degree-5 fit trained on S^(1)
  const s1Fn = (x: number) => evalPoly(DEG5_FITS[0], x);
  drawClippedCurve(g, leftAx, s1Fn, {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.96,
    glow: 12,
    main: true,
  });

  // Original S^(1) training points dim smoothly as fresh test set S^(2) arrives
  const s1PtA = intro * mix(1, 0.22, tOnS2);
  for (const [xv, yv] of S1_PTS) {
    drawGlowDot(g, leftAx.px(xv), leftAx.py(yv), 6.2, P.cyan, {a: s1PtA, glow: 6});
  }

  // Fresh test set S^(2) drops in with vivid coral squared-error vertical spikes!
  if (tOnS2 > 0.005) {
    for (const [xv, yv] of S2_PTS) {
      const sx = leftAx.px(xv);
      const syTest = leftAx.py(yv);
      const syPred = Math.max(leftAx.y1, Math.min(leftAx.y0, leftAx.py(s1Fn(xv))));
      const errT = Math.max(tOnS2 * 0.5, tErr);
      g.line([sx, syTest, sx, mix(syTest, syPred, errT)], P.coral, 3.2, errT * 0.94, false, true, false, 10);
      drawGlowDot(g, sx, syTest, 6.8, P.green, {a: tOnS2, glow: 10, main: true});
    }
    g.tex(
      `\\textcolor{${P.cyan}}{\\hat{h}_{S^{(1)}}} \\;\\text{on}\\; \\textcolor{${P.green}}{S^{(2)}}`,
      (leftAx.x0 + leftAx.x1) * 0.5,
      leftAx.y0 + 62,
      28,
      'formula',
      {color: P.gloss, a: tOnS2 * 0.95},
    );
  }

  // --- Subtle Center Hairline Divider ---
  if (tRight > 0.005) {
    g.line([960, 145, 960, 820], P.axis, 1.5, tRight * 0.45, false, false, true);
  }

  // --- Right Stage: Notes Fig. 8.6 Large-n Recovery of 5th-Degree Polynomial ---
  if (tRight > 0.005) {
    drawAxes2D(g, rightAx, {
      a: tRight * 0.94,
      xTicks: [0, 0.5, 1.0],
      yTicks: [0, 0.5, 1.0, 1.5],
      xFmt: (v) => v.toFixed(1),
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.1,
      main: true,
    });

    safeText(g, 'Large n Recovery', (rightAx.x0 + rightAx.x1) * 0.5, 185, 28, 'anchor', {
      color: P.green,
      a: tRight * 0.96,
      weight: 700,
    });

    // Top-right target identity: theta_5 = theta_4 = theta_3 = 0
    if (tZeroW > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\theta_5 = \\theta_4 = \\theta_3 = 0}`,
        (rightAx.x0 + rightAx.x1) * 0.5,
        118,
        32,
        'formula',
        {a: tZeroW, write: tZeroW},
      );
    }

    // Golden dashed true parabola h*
    drawClippedCurve(g, rightAx, hStar, {
      color: P.gold,
      st: 3.0,
      a: tRight * 0.88,
      dashed: true,
      glow: 10,
    });

    // Growing training point cloud (n = 6 -> 120)
    const activeCount = Math.round(mix(6, LARGE_N_CLOUD.length, tEnorm));
    for (let i = 0; i < activeCount; i++) {
      const [xv, yv] = LARGE_N_CLOUD[i];
      const ptA = i < 6 ? tRight : tRight * clamp((tEnorm * LARGE_N_CLOUD.length - i + 6) / 10);
      if (ptA <= 0.005) continue;
      drawGlowDot(g, rightAx.px(xv), rightAx.py(yv), i < 6 ? 5.8 : 3.8, P.cyan, {
        a: ptA * (i < 6 ? 0.9 : 0.72),
        glow: i < 6 ? 8 : 3,
        coreRatio: 0.25,
      });
    }

    // Real least-squares 5th-degree curve smoothly un-wiggling onto h*(x)!
    const recCoeffs = recoveryCoeffsAt(tEnorm);
    const recFn = (x: number) => evalPoly(recCoeffs, x);
    const [aWig, aClean] = crossfade(tRecov);
    if (aWig > 0.01) {
      drawClippedCurve(g, rightAx, recFn, {
        color: P.cyan,
        st: 3.6,
        a: tRight * aWig,
        glow: 10,
        main: true,
      });
    }
    if (aClean > 0.01) {
      drawClippedCurve(g, rightAx, recFn, {
        color: P.green,
        st: 3.8,
        a: tRight * aClean,
        glow: 14,
        main: true,
      });
    }

    // Compact live higher-order weight magnitude bars |theta_3|, |theta_4|, |theta_5| -> 0
    // Positioned cleanly in upper-left open black velvet corner of rightAx (zero dot overlap!)
    if (tZeroW > 0.005) {
      const barBaseY = 335;
      const barMaxH = 74;
      const barXs = [1132, 1206, 1280];
      const barLabels = ['|\\theta_3|', '|\\theta_4|', '|\\theta_5|'];
      const initNorm = [
        Math.max(1e-3, Math.abs(DEG5_FITS[0][3])),
        Math.max(1e-3, Math.abs(DEG5_FITS[0][4])),
        Math.max(1e-3, Math.abs(DEG5_FITS[0][5])),
      ];
      g.line([1094, barBaseY, 1320, barBaseY], P.axis, 1.6, tZeroW * 0.75);
      for (let j = 0; j < 3; j++) {
        const mag = clamp(Math.abs(recCoeffs[3 + j]) / initNorm[j]);
        const h = Math.max(3, mag * barMaxH);
        const [aHot, aZero] = crossfade(tEnorm);
        if (aHot > 0.01) {
          g.gradRect([barXs[j] - 16, barBaseY - h, 32, h], P.coral, P.orange, {
            dir: 'y',
            line: P.coral,
            st: 1.2,
            a: tZeroW * aHot * 0.9,
          });
        }
        if (aZero > 0.01) {
          g.gradRect([barXs[j] - 16, barBaseY - h, 32, h], P.green, P.lightCyan, {
            dir: 'y',
            line: P.green,
            st: 1.2,
            a: tZeroW * aZero * 0.92,
          });
        }
        g.tex(barLabels[j], barXs[j], barBaseY + 28, 21, 'formula', {
          color: P.gloss,
          a: tZeroW * 0.92,
        });
      }
    }

    // Live sample count footer under right plot
    g.tex(`\\textcolor{${P.cyan}}{n = ${activeCount}}`, (rightAx.x0 + rightAx.x1) * 0.5, rightAx.y0 + 62, 28, 'formula', {
      a: tRight * 0.95,
    });
  }
}

// ===========================================================================
// s07 · s07_just_right_inductive_bias (2530f)
// Three emerald quadratic fits hug golden h*(x) across S^(1), S^(2), S^(3),
// then smoothly merge onto a single wide stage revealing a tight confidence ribbon
// with subtle irreducible coral noise ticks.
// ===========================================================================
function justRightInductiveBias(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tQuad = on(b, 'quadratic', 56);
  const tInd = on(b, 'inductive', 46);
  const tMerge = on(b, 'acrossThree', 76);
  const tTight = on(b, 'tight', 46);
  const tNoise = on(b, 'noise', 48);

  // Top centered formula: quadratic hypothesis class
  if (tQuad > 0.005) {
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x)} = \\theta_0 + \\theta_1 x + \\theta_2 x^{2}`, 960, 116, 40, 'formula', {
      color: P.white,
      a: tQuad,
      write: tQuad,
    });
  }

  // All 3 panels glide smoothly into the single centered HERO_BOX on 'acrossThree'
  for (let k = 0; k < 3; k++) {
    const box = lerpBox(TRIPTYCH_BOXES[k], HERO_BOX, tMerge);
    const ax = createAxes2D({
      ...box,
      xRange: [0, 1],
      yRange: [0, 1.5],
    });

    const axAlpha = k === 1 ? intro * 0.94 : intro * 0.92 * (1 - ease(tMerge * 1.4));
    if (axAlpha > 0.005) {
      drawAxes2D(g, ax, {
        a: axAlpha,
        xTicks: k === 1 && tMerge > 0.5 ? [0, 0.2, 0.4, 0.6, 0.8, 1.0] : [0, 0.5, 1.0],
        yTicks: [0, 0.5, 1.0, 1.5],
        xFmt: (v) => v.toFixed(1),
        yFmt: (v) => v.toFixed(1),
        gridAlpha: 0.1,
        main: true,
      });
    }

    // Golden dashed true parabola h*
    const hAlpha = k === 1 ? intro * 0.9 : intro * 0.86 * (1 - ease(tMerge * 1.4));
    if (hAlpha > 0.005) {
      drawClippedCurve(g, ax, hStar, {
        color: P.gold,
        st: mix(2.8, 3.4, tMerge),
        a: hAlpha,
        dashed: true,
        glow: 10,
      });
    }

    // Emerald quadratic fit hugging h*(x)
    const qFn = (x: number) => evalPoly(QUAD_FITS[k], x);
    if (tQuad > 0.005) {
      drawClippedCurve(g, ax, qFn, {
        color: P.green,
        st: mix(3.4, 3.0, tMerge),
        a: intro * tQuad * mix(0.96, 0.85, tMerge),
        t: tQuad,
        glow: 12,
        main: true,
      });
    }

    // Training dots + subtle coral irreducible observation residuals
    const ptA = k === 1 ? intro : intro * (1 - tMerge * 0.62);
    if (ptA > 0.005) {
      for (const [xv, yv] of TRAINING_SETS[k]) {
        const sx = ax.px(xv);
        const syPt = ax.py(yv);
        const syFit = ax.py(qFn(xv));
        const resA = Math.max(tQuad * 0.45, tNoise * 0.92);
        if (resA > 0.005) {
          g.line([sx, syPt, sx, syFit], P.coral, mix(1.6, 2.4, tNoise), ptA * resA, false, false, false, tNoise * 6);
        }
        drawGlowDot(g, sx, syPt, 6.2, SET_COLORS[k], {a: ptA, glow: 8});
      }
    }

    const lblA = intro * (1 - ease(tMerge * 1.5));
    if (lblA > 0.005) {
      g.tex(
        `\\textcolor{${SET_COLORS[k]}}{S^{(${k + 1})}}`,
        (box.x0 + box.x1) * 0.5,
        box.y0 + 62,
        28,
        'formula',
        {a: lblA},
      );
    }
  }

  // Tight translucent emerald convergence envelope once merged onto HERO_BOX
  if (tMerge > 0.4) {
    const bandT = ease((tMerge - 0.4) / 0.6);
    const heroAx = createAxes2D({...HERO_BOX, xRange: [0, 1], yRange: [0, 1.5]});
    const fnHi = (x: number) => Math.max(...QUAD_FITS.map((c) => evalPoly(c, x)));
    const fnLo = (x: number) => Math.min(...QUAD_FITS.map((c) => evalPoly(c, x)));
    drawCurveBand(g, heroAx, fnHi, fnLo, {
      fill: P.green,
      a: bandT * Math.max(0.75, tTight),
      fillAlpha: 0.28,
    });
  }

  // Sparse Pure-English labels
  if (tQuad > 0.005) {
    safeText(g, 'Quadratic Fit', 345, 255, 26, 'anchor', {
      color: P.green,
      a: tQuad * (1 - ease(tMerge * 1.5)) * 0.95,
      weight: 700,
    });
  }
  if (tInd > 0.005) {
    safeText(g, 'Inductive Bias', 960, mix(255, 834, tMerge), 28, 'anchor', {
      color: P.gold,
      a: tInd * 0.96,
      weight: 700,
    });
  }
  if (tNoise > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\sigma^2 > 0}`, 1605, 258, 28, 'formula', {
      a: tNoise * 0.94,
      align: 'right',
    });
  }
}

// ===========================================================================
// s08 · s08_classical_u_curve_and_interpolation (2883f)
// Full-screen canonical Bias-Variance U-Curve (Notes Fig. 8.8):
//   - Cyan Bias^2 drops steeply and hits 0 at optimal complexity d*
//   - Coral Variance climbs steadily across model complexity d
//   - Golden Test Error traces the classic U-shaped valley above the sigma^2 floor
//   - Dashed green Train Error hits exact 0 at Interpolation (d = n)
//   - Subtle far-right mystery glow foreshadowing Ben Recht / Modern Double Descent!
// ===========================================================================
function classicalUCurveAndInterpolation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tU = on(b, 'uCurve', 50);
  const tBias = on(b, 'biasDrops', 62);
  const tFocus = on(b, 'focus', 48);
  const tVar = on(b, 'variance', 62);
  const tInterp = on(b, 'interp', 54);
  const tZeroLoss = on(b, 'zeroLoss', 48);
  const tRecht = on(b, 'recht', 64);

  const ax = createAxes2D({
    x0: 195,
    x1: 1715,
    y0: 785,
    y1: 145,
    xRange: [0, 10],
    yRange: [0, 1.05],
  });

  // Clean full-screen coordinate stage
  const axA = Math.max(intro * 0.8, tU);
  drawAxes2D(g, ax, {
    a: axA,
    xTicks: [1, 3.2, 5.5, 7.4, 9.5],
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    xFmt: (v) => (Math.abs(v - U_OPT_D) < 0.05 ? '' : Math.abs(v - U_INTERP_D) < 0.05 ? '' : ''),
    yFmt: (v) => v.toFixed(2),
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Model Complexity', (ax.x0 + ax.x1) * 0.5, ax.y0 + 54, 26, 'anchor', {
    color: P.gloss,
    a: axA * 0.92,
  });
  g.tex('d', ax.x1 + 36, ax.y0, 30, 'formula', {color: P.gloss, a: axA * 0.94});
  safeText(g, 'Error', ax.x0 - 16, ax.y1 - 36, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.92,
    align: 'right',
  });

  // Subtle irreducible noise floor sigma^2 dashed line at y = U_NOISE_FLOOR
  const syNoise = ax.py(U_NOISE_FLOOR);
  g.line([ax.x0, syNoise, ax.x1, syNoise], P.axis, 1.6, axA * 0.55, false, false, true);
  g.tex(`\\sigma^2`, ax.x0 - 18, syNoise, 24, 'formula', {
    color: P.gloss,
    a: axA * 0.78,
    align: 'right',
  });

  // Far-right modern overparameterized mystery glow (foreshadowing Double Descent in Act 4!)
  if (tRecht > 0.005) {
    const xInt = ax.px(U_INTERP_D);
    g.gradRect([xInt, ax.y1 + 6, ax.x1 - xInt, ax.y0 - ax.y1 - 6], P.purple, P.bg, {
      dir: 'x',
      line: P.purple,
      st: 0,
      a: tRecht * 0.22,
      main: false,
    });
    // Subtle dotted teasing second-descent curve dipping gracefully in the far right!
    const teasePts: Point[] = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const d = mix(U_INTERP_D + 0.15, 9.85, u);
      const yVal = 0.26 + 0.52 * Math.exp(-u * 3.8);
      teasePts.push([ax.px(d), ax.py(yVal)]);
    }
    g.path(teasePts, P.purple, 3.0, tRecht * 0.85, true, true, 14);
    g.tex(`\\textcolor{${P.purple}}{?}`, ax.px(9.15), ax.py(0.38), 44, 'formula', {
      a: tRecht * 0.92,
    });
    safeText(g, 'Zhang et al. 2017', ax.px(9.65), ax.y1 + 36, 20, 'source', {
      color: P.gloss,
      a: tRecht * 0.85,
      align: 'right',
    });
  }

  // Optimal vertical dashed guide at d*
  const sxOpt = ax.px(U_OPT_D);
  if (tBias > 0.005) {
    g.line([sxOpt, ax.y0, sxOpt, ax.y1 + 24], P.gold, 2.0, tBias * 0.62, false, false, true, 6);
    g.tex(`\\textcolor{${P.gold}}{d^*}`, sxOpt, ax.y0 + 34, 28, 'formula', {a: tBias * 0.96});
  }

  // 1) Cyan Bias^2 curve dropping steeply to 0 at d*
  if (tBias > 0.005) {
    drawClippedCurve(g, ax, uBiasSq, {
      color: P.cyan,
      st: 3.8,
      a: tBias * 0.96,
      t: tBias,
      xMin: 0.15,
      xMax: 7.4,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\mathrm{Bias}^{2}}`, ax.px(1.22), ax.py(0.18), 28, 'formula', {
      a: tBias * 0.96,
      align: 'right',
    });
  }

  // 2) Coral Variance curve climbing steeply across complexity d
  const varT = Math.max(tFocus * 0.35, tVar);
  if (varT > 0.005) {
    drawClippedCurve(g, ax, uVariance, {
      color: P.coral,
      st: 3.8,
      a: varT * 0.96,
      t: varT,
      xMin: 0.15,
      xMax: 8.6,
      glow: 12,
      main: true,
    });
    safeText(g, 'Variance', ax.px(6.15), ax.py(uVariance(6.15)) + 36, 26, 'anchor', {
      color: P.coral,
      a: varT * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // 3) Golden Hero Total Test Error U-Curve
  const uDrawT = Math.max(tU * 0.25, tVar);
  if (uDrawT > 0.005) {
    drawClippedCurve(g, ax, uTestError, {
      color: P.gold,
      st: 4.8,
      a: uDrawT,
      t: uDrawT,
      xMin: 0.2,
      xMax: 8.35,
      glow: 16,
      main: true,
    });
    // Glowing golden U-valley minimum dot at d*
    const optDotA = ease((uDrawT - 0.35) / 0.4);
    if (optDotA > 0.005) {
      drawGlowDot(g, sxOpt, ax.py(uTestError(U_OPT_D)), 8.5, P.gold, {a: optDotA, glow: 16, main: true});
      drawRing(g, sxOpt, ax.py(uTestError(U_OPT_D)), 15, P.white, {st: 2.0, a: optDotA * 0.8});
      safeText(g, 'Test Error', ax.px(5.25), ax.py(uTestError(5.25)) - 40, 28, 'anchor', {
        color: P.gold,
        a: optDotA * 0.98,
        align: 'right',
        weight: 700,
      });
    }
  }

  // 4) Dashed Green Training Error hitting exact 0 at Interpolation threshold
  const intT = Math.max(tInterp, tZeroLoss);
  if (intT > 0.005) {
    drawClippedCurve(g, ax, uTrainError, {
      color: P.green,
      st: 3.2,
      a: intT * 0.92,
      t: intT,
      xMin: 0.15,
      xMax: 9.6,
      dashed: true,
      glow: 8,
      main: true,
    });
    const sxInt = ax.px(U_INTERP_D);
    g.line([sxInt, ax.y0, sxInt, ax.y1 + 18], P.lightCyan, 2.4, intT * 0.82, false, false, true, 8);
    drawGlowDot(g, sxInt, ax.py(0), 7.8, P.green, {a: intT, glow: 12});
    safeText(g, 'Interpolation', sxInt, ax.y1 - 24, 26, 'anchor', {
      color: P.lightCyan,
      a: intT * 0.96,
      weight: 700,
    });
    safeText(g, 'Train Error', ax.px(2.45), ax.py(0.47), 24, 'anchor', {
      color: P.green,
      a: intT * 0.92,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s09 · s09_training_vs_test_risk_plate (2174f)
// 300gsm ARCHIVAL COTTON PAPER + WATERCOLOR + FOUNTAIN-PEN DERIVATION PLATE #1!
// Grounded in Ma & Ng, CS229 Notes, Ch. 8, pp. 115-116. ZERO CJK, ZERO jitter.
// ===========================================================================
function trainingVsTestRiskPlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tEmp = on(b, 'empRisk', 54);
  const tProxy = on(b, 'proxy', 44);
  const tPop = on(b, 'popRisk', 54);
  const tGap = on(b, 'genGap', 52);
  const tHighTr = on(b, 'highTrain', 48);
  const tTestComb = on(b, 'testCombines', 48);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (86.5% wide, 84.3% of ART_BOTTOM, ends at y=845 << 890)
  const px = 130;
  const py = 95;
  const pw = 1660;
  const ph = 750;
  g.paper([px, py, pw, ph], intro, 22907);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colEmp = PAPER_INK.prussian;
  const colPop = PAPER_INK.emerald;
  const colGap = PAPER_INK.vermilion;
  const colOchre = PAPER_INK.ochre;

  // --- Scholarly Masthead + Double Hand-Ruled Booktabs Rule ---
  safeText(g, 'Empirical Risk vs. Population Risk', 960, 140, 30, 'anchor', {
    color: ink,
    a: intro * 0.95,
    weight: 700,
  });
  g.booktabsRule(220, 1700, 174, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 46)),
    double: true,
    seed: 701,
  });

  // --- Upper Band (y = 248): Empirical Training Risk J(theta) ---
  const empY = 250;
  const empTex = `\\textcolor{${colEmp}}{J(\\theta)} = \\frac{1}{n}\\sum_{i=1}^{n} \\bigl(y^{(i)} - h_{\\theta}(x^{(i)})\\bigr)^{2}`;
  if (tEmp > 0.005) {
    // Prussian archival accent bar + soft label on left
    g.watercolor([228, empY - 28, 8, 56], colEmp, {
      a: tEmp * 0.95,
      t: tEmp,
      style: 'bar',
      seed: 703,
      pooling: 0.88,
    });
    safeText(g, 'Empirical Risk', 258, empY - 8, 25, 'anchor', {
      color: colEmp,
      a: tEmp * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Training Loss', 258, empY + 22, 20, 'gloss', {
      color: sepia,
      a: tEmp * 0.86,
      align: 'left',
    });

    // Translucent Prussian watercolor wash behind J(theta)
    const mEmp = measureTex(empTex, 42);
    const washProg = ease((tEmp - 0.45) / 0.55);
    if (washProg > 0.01) {
      g.watercolor([1055 - mEmp.width * 0.5 - 16, empY - 34, mEmp.width + 32, 68], PAPER_INK.prussianWash, {
        a: 0.48,
        t: washProg,
        style: 'wash',
        seed: 709,
        pooling: 0.78,
      });
    }
    g.tex(empTex, 1055, empY, 42, 'formula', {
      color: ink,
      a: clamp(tEmp * 2.2),
      write: tEmp,
      ink: 'fountain',
    });
  }

  // --- Hand-Inked Connector Arrow: Empirical Risk --(proxy)--> Population Risk ---
  if (tProxy > 0.005) {
    g.inkLine([1055, 304, 1055, 372], sepia, {
      st: 2.4,
      a: tProxy * 0.86,
      t: tProxy,
      arrow: true,
      seed: 719,
      wobble: 0.7,
      wetTip: true,
    });
    safeText(g, 'proxy for', 1076, 338, 21, 'gloss', {
      color: sepia,
      a: tProxy * 0.88,
      align: 'left',
    });
  }

  // --- Middle Band (y = 430): Population Test Risk L(theta) ---
  const popY = 430;
  const popTex = `\\textcolor{${colPop}}{L(\\theta)} = \\mathbb{E}_{(x,y)\\sim\\mathcal{D}}\\!\\bigl[(y - h_{\\theta}(x))^{2}\\bigr]`;
  if (tPop > 0.005) {
    g.watercolor([228, popY - 28, 8, 56], colPop, {
      a: tPop * 0.95,
      t: tPop,
      style: 'bar',
      seed: 727,
      pooling: 0.88,
    });
    safeText(g, 'Population Risk', 258, popY - 8, 25, 'anchor', {
      color: colPop,
      a: tPop * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Unseen Test Error', 258, popY + 22, 20, 'gloss', {
      color: sepia,
      a: tPop * 0.86,
      align: 'left',
    });

    const mPop = measureTex(popTex, 42);
    const washProg = ease((tPop - 0.45) / 0.55);
    if (washProg > 0.01) {
      g.watercolor([1055 - mPop.width * 0.5 - 16, popY - 34, mPop.width + 32, 68], PAPER_INK.emeraldWash, {
        a: 0.46,
        t: washProg,
        style: 'wash',
        seed: 733,
        pooling: 0.78,
      });
    }
    g.tex(popTex, 1055, popY, 42, 'formula', {
      color: ink,
      a: clamp(tPop * 2.2),
      write: tPop,
      ink: 'fountain',
    });
  }

  // Single booktabs rule separating core definitions from Lower Attribution Plates
  g.booktabsRule(220, 1700, 504, ruleInk, {
    a: intro * 0.65,
    t: ease(clamp((b.frame - 24) / 50)),
    double: false,
    seed: 739,
  });

  // --- Lower-Left Plate (x: 220..880, y: 530..805): Pen-and-Watercolor Generalization Gap Diagram ---
  if (tGap > 0.005) {
    safeText(g, 'Generalization Gap', 540, 546, 25, 'anchor', {
      color: colGap,
      a: tGap * 0.96,
      weight: 700,
    });
    g.tex(
      `\\textcolor{${colGap}}{\\mathrm{Gap}} = \\textcolor{${colPop}}{L(\\theta)} - \\textcolor{${colEmp}}{J(\\theta)}`,
      540,
      592,
      28,
      'formula',
      {color: ink, a: tGap, ink: 'fountain'},
    );

    // Hand-inked horizontal baseline & two watercolor risk bars
    const baseY = 758;
    const barW = 104;
    const xBarJ = 345;
    const xBarL = 545;
    const hJ = 66 * tGap;
    const hL = 132 * tGap;

    g.inkLine([275, baseY, 815, baseY], ink, {st: 2.0, a: tGap * 0.85, t: tGap, seed: 743, wobble: 0.5});

    // Left bar: Empirical Risk J(theta)
    g.watercolor([xBarJ, baseY - hJ, barW, hJ], PAPER_INK.prussianWash, {
      a: tGap * 0.85,
      t: tGap,
      style: 'wash',
      seed: 751,
      pooling: 0.82,
    });
    g.inkLine([xBarJ, baseY - hJ, xBarJ + barW, baseY - hJ], colEmp, {st: 2.2, a: tGap * 0.9, t: tGap, seed: 757});
    g.tex(`\\textcolor{${colEmp}}{J(\\theta)}`, xBarJ + barW * 0.5, baseY + 26, 24, 'formula', {
      a: tGap,
      ink: 'fountain',
    });

    // Right bar: Population Risk L(theta) with vermilion Generalization Gap top slice
    g.watercolor([xBarL, baseY - hJ, barW, hJ], PAPER_INK.emeraldWash, {
      a: tGap * 0.72,
      t: tGap,
      style: 'wash',
      seed: 761,
      pooling: 0.75,
    });
    g.watercolor([xBarL, baseY - hL, barW, hL - hJ], PAPER_INK.vermilionWash, {
      a: tGap * 0.85,
      t: tGap,
      style: 'wash',
      seed: 769,
      pooling: 0.85,
    });
    g.inkLine([xBarL, baseY - hL, xBarL + barW, baseY - hL], colPop, {st: 2.2, a: tGap * 0.9, t: tGap, seed: 773});
    g.tex(`\\textcolor{${colPop}}{L(\\theta)}`, xBarL + barW * 0.5, baseY + 26, 24, 'formula', {
      a: tGap,
      ink: 'fountain',
    });

    // Dashed horizontal guide from J(theta) top across to L(theta) + Vermilion gap bracket
    g.inkLine([xBarJ + barW + 8, baseY - hJ, xBarL + barW + 18, baseY - hJ], ruleInk, {
      st: 1.5,
      a: tGap * 0.75,
      t: tGap,
      dashed: true,
      seed: 787,
    });
    drawBracket(g, xBarL + barW + 24, baseY - hL, baseY - hJ, 'right', {
      color: colGap,
      st: 2.4,
      a: tGap * 0.92,
      hook: 10,
    });
    g.tex(`\\textcolor{${colGap}}{L - J}`, xBarL + barW + 42, baseY - (hJ + hL) * 0.5, 24, 'formula', {
      a: tGap * 0.95,
      align: 'left',
      ink: 'fountain',
    });
  }

  // Subtle vertical hand-ruled margin dividing lower-left diagram & lower-right error attribution key
  g.inkLine([912, 526, 912, 795], ruleInk, {
    st: 1.3,
    a: intro * 0.58,
    t: ease(clamp((b.frame - 36) / 56)),
    seed: 797,
    wobble: 0.4,
    wetTip: false,
  });

  // --- Lower-Right Plate (x: 955..1695, y: 535..795): Diagnostic Error Attribution ---
  if (tHighTr > 0.005) {
    const r1Y = 602;
    g.watercolor([964, r1Y - 34, 8, 68], colEmp, {
      a: tHighTr * 0.94,
      t: tHighTr,
      style: 'bar',
      seed: 809,
      pooling: 0.88,
    });
    g.watercolor([978, r1Y - 36, 708, 72], PAPER_INK.prussianWash, {
      a: tHighTr * 0.36,
      t: tHighTr,
      style: 'wash',
      seed: 811,
      pooling: 0.55,
    });
    g.tex(
      `\\text{High } \\textcolor{${colEmp}}{J(\\theta)} \\;\\Longrightarrow\\; \\textcolor{${colOchre}}{\\text{Bias / Underfitting}}`,
      1332,
      r1Y,
      27,
      'formula',
      {color: ink, a: tHighTr, ink: 'fountain'},
    );
  }

  if (tTestComb > 0.005) {
    const r2Y = 720;
    g.watercolor([964, r2Y - 34, 8, 68], colGap, {
      a: tTestComb * 0.94,
      t: tTestComb,
      style: 'bar',
      seed: 821,
      pooling: 0.88,
    });
    g.watercolor([978, r2Y - 36, 708, 72], PAPER_INK.goldWash, {
      a: tTestComb * 0.48,
      t: tTestComb,
      style: 'wash',
      seed: 823,
      pooling: 0.62,
    });
    g.tex(`\\textcolor{${colPop}}{L(\\theta)} = \\textcolor{${colEmp}}{\\mathrm{Bias}^{2}} + \\textcolor{${colGap}}{\\mathrm{Variance}} + \\sigma^{2}`, 1332, r2Y, 28, 'formula', {
      color: ink,
      a: tTestComb,
      ink: 'fountain',
    });
  }

  // Archival source attribution at bottom-right (y = 824 <= 845)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 8, pp. 115-116', px + pw - 52, py + ph - 22, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s10 · s10_classification_wiggly_islands (2522f)
// Side-by-side 2D feature planes:
//   Left:  Smooth natural decision frontier (cyan upper half vs coral lower half)
//   Right: Overfit classifier carving jagged disconnected pockets around 3 isolated noisy outliers!
//          Golden test probe nudges by tiny dx across an island perimeter -> instant class flip!
// ===========================================================================
function classificationWigglyIslands(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPlane = on(b, 'plane', 50);
  const tCol = on(b, 'colors', 48);
  const tIsl = on(b, 'islands', 62);
  const tNudge = on(b, 'focus', 78);
  const tFront = on(b, 'frontier', 64);
  const tPock = on(b, 'pockets', 50);

  const leftAx = createAxes2D({
    x0: 112,
    x1: 872,
    y0: 785,
    y1: 195,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  const rightAx = createAxes2D({
    x0: 1048,
    x1: 1808,
    y0: 785,
    y1: 195,
    xRange: [0, 1],
    yRange: [0, 1],
  });

  const planeA = Math.max(intro * 0.78, tPlane);

  // Helper to paint translucent upper (cyan) and lower (coral) smooth decision regions + frontier curve
  const paintBaseRegions = (ax: Axes2D, a: number, curveT: number) => {
    const steps = 48;
    const bPts: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = i / steps;
      bPts.push([ax.px(x), ax.py(smoothBoundaryY(x))]);
    }
    const upperPoly: Point[] = [[ax.x0, ax.y1], [ax.x1, ax.y1], ...[...bPts].reverse()];
    const lowerPoly: Point[] = [[ax.x0, ax.y0], ...bPts, [ax.x1, ax.y0]];
    g.poly(upperPoly, {fill: P.cyan, a: a * curveT, fillAlpha: 0.13, main: false});
    g.poly(lowerPoly, {fill: P.coral, a: a * curveT, fillAlpha: 0.13, main: false});
    drawClippedCurve(g, ax, smoothBoundaryY, {
      color: P.white,
      st: 3.4,
      a: a * curveT * 0.92,
      t: curveT,
      glow: 10,
      main: true,
    });
  };

  // Helper to paint the identical 2D blue/cyan circles & red/coral crosses on both planes
  const paintPoints = (ax: Axes2D, a: number, highlightOutliers: number) => {
    for (const pt of CLASS_POINTS) {
      const sx = ax.px(pt.x);
      const sy = ax.py(pt.y);
      if (pt.cls === 0) {
        drawGlowDot(g, sx, sy, 7.2, P.cyan, {a, glow: 8, main: false});
      } else {
        drawCross(g, sx, sy, 8.2, P.coral, {st: 3.0, a, glow: 8, main: false});
      }
      if (pt.outlier && highlightOutliers > 0.01) {
        drawRing(g, sx, sy, 14.5, P.gold, {st: 1.8, a: a * highlightOutliers * 0.72, glow: 6});
      }
    }
  };

  // --- Left Feature Plane: Smooth Decision Boundary ---
  drawAxes2D(g, leftAx, {
    a: planeA * 0.92,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  paintBaseRegions(leftAx, planeA, Math.max(tCol, tPlane * 0.6));
  paintPoints(leftAx, Math.max(planeA * 0.65, tCol), 0);

  safeText(g, 'Smooth Boundary', (leftAx.x0 + leftAx.x1) * 0.5, 134, 28, 'anchor', {
    color: P.lightCyan,
    a: planeA * 0.96,
    weight: 700,
  });
  g.tex('x_1', leftAx.x1 + 28, leftAx.y0, 24, 'formula', {color: P.gloss, a: planeA * 0.85});
  g.tex('x_2', leftAx.x0, leftAx.y1 - 28, 24, 'formula', {color: P.gloss, a: planeA * 0.85});

  // Gentle frontier test probe on left plane (arrives on 'frontier' cue)
  if (tFront > 0.005) {
    const pxL = 0.45;
    const pyL = mix(smoothBoundaryY(pxL) + 0.075, smoothBoundaryY(pxL) - 0.075, tFront);
    const sxL = leftAx.px(pxL);
    const syL = leftAx.py(pyL);
    const [aCyanL, aCoralL] = crossfade(ease((tFront - 0.35) / 0.3));
    if (aCyanL > 0.01) drawRing(g, sxL, syL, 16, P.cyan, {st: 3.0, a: tFront * aCyanL, glow: 10});
    if (aCoralL > 0.01) drawRing(g, sxL, syL, 16, P.coral, {st: 3.0, a: tFront * aCoralL, glow: 10});
    drawGlowDot(g, sxL, syL, 6.2, P.gold, {a: tFront, glow: 12});
  }

  // Subtle center divider
  g.line([960, 120, 960, 825], P.axis, 1.5, planeA * 0.42, false, false, true);

  // --- Right Feature Plane: Overfit Disconnected Islands ---
  drawAxes2D(g, rightAx, {
    a: planeA * 0.92,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  paintBaseRegions(rightAx, planeA, Math.max(tCol, tPlane * 0.6));

  // Jagged closed overfit islands carved around the 3 isolated noisy outliers!
  if (tIsl > 0.005) {
    ISLAND_SPECS.forEach((isl, idx) => {
      const iT = ease((tIsl * 1.25 - idx * 0.14) / 0.72);
      if (iT <= 0.005) return;
      const loop = islandLoopPts(isl.cx, isl.cy, isl.rx * iT, isl.ry * iT, isl.seed, 48);
      const screenPoly: Point[] = loop.map(([x, y]) => [rightAx.px(x), rightAx.py(y)]);
      const col = isl.cls === 0 ? P.cyan : P.coral;
      g.poly(screenPoly, {
        fill: col,
        line: P.white,
        st: 2.8,
        a: iT * 0.95,
        fillAlpha: 0.34,
        glow: 10,
        main: true,
      });

      // Highlight disconnected pockets with dashed golden warning halos on 'pockets' cue
      if (tPock > 0.005) {
        const ringLoop = islandLoopPts(isl.cx, isl.cy, isl.rx * 1.28, isl.ry * 1.28, isl.seed, 40);
        const ringPts: Point[] = [...ringLoop.map(([x, y]): Point => [rightAx.px(x), rightAx.py(y)]), [rightAx.px(ringLoop[0][0]), rightAx.py(ringLoop[0][1])]];
        g.path(ringPts, P.gold, 2.0, tPock * 0.85, false, true, 8);
      }
    });
  }

  paintPoints(rightAx, Math.max(planeA * 0.65, tCol), tIsl * 0.5);

  safeText(g, 'Overfit Islands', (rightAx.x0 + rightAx.x1) * 0.5, 134, 28, 'anchor', {
    color: P.coral,
    a: Math.max(planeA * 0.45, tIsl) * 0.96,
    weight: 700,
  });
  g.tex('x_1', rightAx.x1 + 28, rightAx.y0, 24, 'formula', {color: P.gloss, a: planeA * 0.85});
  g.tex('x_2', rightAx.x0, rightAx.y1 - 28, 24, 'formula', {color: P.gloss, a: planeA * 0.85});

  // Golden test probe nudging by tiny dx across the hero coral island edge (island #1 at cx=0.56, cy=0.78)
  if (tNudge > 0.005) {
    const heroIsl = ISLAND_SPECS[1];
    // Starts just outside the right rim (in cyan zone), nudges slightly left across boundary into coral island
    const xStart = heroIsl.cx + heroIsl.rx * 1.26;
    const xEnd = heroIsl.cx + heroIsl.rx * 0.56;
    const probeX = mix(xStart, xEnd, tNudge);
    const probeY = heroIsl.cy + 0.01;
    const sx = rightAx.px(probeX);
    const sy = rightAx.py(probeY);
    const sx0 = rightAx.px(xStart);

    // Tiny displacement vector dx arrow
    g.line([sx0, sy, sx, sy], P.gold, 2.6, tNudge * 0.92, true, false, false, 8);
    g.tex(`\\textcolor{${P.gold}}{dx}`, (sx0 + sx) * 0.5 + 14, sy - 28, 24, 'formula', {
      a: tNudge * 0.96,
    });

    // Smooth dual-layer class-flip halo (cyan outside -> coral inside island!)
    const flipProg = ease((tNudge - 0.38) / 0.28);
    const [aCyanR, aCoralR] = crossfade(flipProg);
    if (aCyanR > 0.01) drawRing(g, sx, sy, 18, P.cyan, {st: 3.4, a: tNudge * aCyanR, glow: 14});
    if (aCoralR > 0.01) drawRing(g, sx, sy, 18, P.coral, {st: 3.4, a: tNudge * aCoralR, glow: 14});
    drawGlowDot(g, sx, sy, 6.8, P.gold, {a: tNudge, glow: 14, main: true});

    // Crisp bottom readout under right plane showing instant flip (y = 842 << 890)
    const [aLab0, aLab1] = phaseSwap(flipProg);
    if (aLab0 > 0.01) {
      g.tex(`\\hat{y}(x) = \\textcolor{${P.cyan}}{-1}`, (rightAx.x0 + rightAx.x1) * 0.5, 842, 28, 'formula', {
        color: P.white,
        a: tNudge * aLab0,
      });
    }
    if (aLab1 > 0.01) {
      g.tex(`\\hat{y}(x + dx) = \\textcolor{${P.coral}}{+1}`, (rightAx.x0 + rightAx.x1) * 0.5, 842, 28, 'formula', {
        color: P.white,
        a: tNudge * aLab1,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Act 1 Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  s01_central_question: centralQuestion,
  s02_true_quadratic_forward_model: trueQuadraticForwardModel,
  s03_random_training_sets: randomTrainingSets,
  s04_linear_underfitting_high_bias: linearUnderfittingHighBias,
  s05_high_degree_overfitting_variance: highDegreeOverfittingVariance,
  s06_fitting_noise_not_signal: fittingNoiseNotSignal,
  s07_just_right_inductive_bias: justRightInductiveBias,
  s08_classical_u_curve_and_interpolation: classicalUCurveAndInterpolation,
  s09_training_vs_test_risk_plate: trainingVsTestRiskPlate,
  s10_classification_wiggly_islands: classificationWigglyIslands,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
