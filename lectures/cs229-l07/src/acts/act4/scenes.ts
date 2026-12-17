// Stanford CS229 L07 · Act 4 (The Modern Twist: Double Descent, Implicit Bias & Adaptive Overfitting)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas: pure mathematical geometry, single-call colored g.tex, ultra-sparse EN labels.
//   2) ZERO jitter: 100% locked 2D camera (zero breatheCam, zero idle sine wobble) -> 60-frame static-shimmer = 0.
//   3) NO cotton-paper plates in Act 4; hero Double Descent (s33), Question #3 (s32), and dual 3D cinema stages (s36, s37).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  S31_INTERP_X,
  S31_OPT_X,
  S32_PTS,
  S33_CLASSICAL_OPT_X,
  S33_PEAK_X,
  S33_PEAK_Y,
  S34_D,
  S35_N,
  S36_MIN_NORM,
  S37_FLAT_X,
  S37_SGD_PATH,
  S37_SHARP_X,
  S39_FIT,
  S39_MODELS,
  s31ClassicalTest,
  s31ClassicalTrain,
  s31ModernTest,
  s32SmoothInterp,
  s32TrueFn,
  s32WigglyInterp,
  s33TestError,
  s33TrainError,
  s34NaiveIntuition,
  s34OptimalRidgeRisk,
  s34UnregRisk,
  s35ErrorVsD,
  s35ErrorVsNorm,
  s35NormVsD,
  s36LossSurface,
  s36ManifoldPt,
  s37Profile1D,
  s37Surface3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE compliant, zero jitter)
// ---------------------------------------------------------------------------

/** Smoothly clipped 2D function curve staying strictly inside axes vertical limits. */
function drawClippedCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    steps = 120,
    color = P.gold,
    st = 3.6,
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
  const yTopLim = Math.max(54, ax.y1 - 6);
  const yBotLim = Math.min(864, ax.y0 + 6);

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

/** Translucent shaded band between two curves yA(x) and yB(x) over [xMin, xMax]. */
function drawCurveBand(
  g: Stage,
  ax: Axes2D,
  fnA: (x: number) => number,
  fnB: (x: number) => number,
  {
    steps = 64,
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

// ===========================================================================
// s31 · s31_classical_warning_broken (2538f)
// Classical U-curve bounded by a coral warning wall at d = n, then a luminous
// cyan-gold beam pierces straight past into the vast Overparameterized regime
// (10^3 -> 10^6 -> 10^9) where train loss stays 0 and test performance improves.
// ===========================================================================
function classicalWarningBroken(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tClass = on(b, 'classical', 46);
  const tU = on(b, 'ucurve', 52);
  const tFocus = on(b, 'focus', 48);
  const tInterp = on(b, 'interp', 48);
  const tExplode = on(b, 'explode', 52);
  const tIgn = on(b, 'ignored', 56);
  const tGiant = on(b, 'giant', 72);
  const tMem = on(b, 'memorize', 44);
  const tBetter = on(b, 'better', 18);

  const ax = createAxes2D({
    x0: 170,
    x1: 1750,
    y0: 775,
    y1: 145,
    xRange: [0, 12],
    yRange: [0, 1.05],
  });

  const axA = Math.max(intro * 0.85, tClass);
  drawAxes2D(g, ax, {
    a: axA,
    xTicks: [2.15, 4.4, 6.9, 9.3, 11.4],
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    xFmt: () => '',
    yFmt: (v) => v.toFixed(2),
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Error', ax.x0 - 16, ax.y1 - 30, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.92,
    align: 'right',
  });
  safeText(g, '# Parameters', (ax.x0 + ax.x1) * 0.5, ax.y0 + 54, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.92,
  });

  const sxWall = ax.px(S31_INTERP_X);

  // Subtle background regime tints
  g.gradRect([ax.x0 + 2, ax.y1 + 6, sxWall - ax.x0 - 2, ax.y0 - ax.y1 - 8], P.blue, P.bg, {
    dir: 'y',
    line: P.blue,
    st: 0,
    a: axA * 0.14,
    main: false,
  });

  // Coral warning zone right of d = n that fades cleanly as practitioners pierce the wall
  const [warnZoneA, overZoneA] = crossfade(tIgn);
  if (tFocus > 0.005 && warnZoneA > 0.005) {
    g.gradRect([sxWall, ax.y1 + 6, ax.x1 - sxWall, ax.y0 - ax.y1 - 8], P.coral, P.bg, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: tFocus * warnZoneA * 0.2,
      main: false,
    });
  }
  if (tIgn > 0.005 && overZoneA > 0.005) {
    g.gradRect([sxWall, ax.y1 + 6, ax.x1 - sxWall, ax.y0 - ax.y1 - 8], P.cyan, P.bg, {
      dir: 'x',
      line: P.cyan,
      st: 0,
      a: overZoneA * 0.16,
      main: false,
    });
  }

  // Classical Regime header inside left half
  safeText(g, 'Classical Regime', (ax.x0 + sxWall) * 0.5, 110, 27, 'anchor', {
    color: P.lightCyan,
    a: Math.max(tClass, tU) * 0.96,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gloss}}{d < n}`, (ax.x0 + sxWall) * 0.5, 148, 26, 'formula', {
    a: Math.max(tClass, tU) * 0.88,
  });

  // Classical U-curve Test Error (gold) over [0.22, 4.4]
  const uProg = Math.max(tClass * 0.35, tU);
  if (uProg > 0.005) {
    drawClippedCurve(g, ax, s31ClassicalTest, {
      color: P.gold,
      st: 4.5,
      a: uProg,
      t: uProg,
      xMin: 0.22,
      xMax: S31_INTERP_X,
      glow: 14,
      main: true,
    });
    const optDotA = ease((uProg - 0.35) / 0.4);
    if (optDotA > 0.005) {
      drawGlowDot(g, ax.px(S31_OPT_X), ax.py(s31ClassicalTest(S31_OPT_X)), 7.5, P.gold, {
        a: optDotA,
        glow: 14,
      });
      safeText(g, 'Test Error', ax.px(2.45), ax.py(s31ClassicalTest(2.45)) - 66, 24, 'anchor', {
        color: P.gold,
        a: optDotA * 0.95,
        weight: 700,
      });
    }
  }

  // Classical Training Error (dashed green) hitting 0 at d = n
  const trProg = Math.max(tU * 0.5, tInterp);
  if (trProg > 0.005) {
    drawClippedCurve(g, ax, s31ClassicalTrain, {
      color: P.green,
      st: 3.0,
      a: trProg * 0.9,
      t: trProg,
      xMin: 0.22,
      xMax: S31_INTERP_X,
      dashed: true,
      glow: 8,
      main: true,
    });
    safeText(g, 'Train Error', ax.px(1.25), ax.py(0.12), 23, 'anchor', {
      color: P.green,
      a: trProg * 0.9,
      weight: 700,
    });
  }

  // Coral dashed warning wall at d = n (dimmed after piercing)
  const wallA = Math.max(tFocus, tInterp);
  if (wallA > 0.005) {
    const wallOpacity = wallA * mix(0.92, 0.36, tIgn);
    g.line([sxWall, ax.y0, sxWall, ax.y1 + 8], P.coral, 3.0, wallOpacity, false, true, true, 10);
    g.tex(`\\textcolor{${P.coral}}{d = n}`, sxWall, ax.y0 + 30, 26, 'formula', {
      a: wallA * 0.95,
    });
    drawGlowDot(g, sxWall, ax.py(0), 7.2, P.green, {a: tInterp, glow: 10});
  }

  // Traditional warning prediction: dashed coral curve exploding upward past d = n
  if (tExplode > 0.005) {
    const explodeAlpha = tExplode * mix(0.94, 0.26, tIgn);
    drawClippedCurve(
      g,
      ax,
      (x) => s31ClassicalTest(S31_INTERP_X) + 0.16 * (x - S31_INTERP_X) + 0.045 * Math.pow(x - S31_INTERP_X, 2),
      {
        color: P.coral,
        st: 3.2,
        a: explodeAlpha,
        t: tExplode,
        xMin: S31_INTERP_X,
        xMax: 7.4,
        dashed: true,
        glow: 10,
        main: false,
      },
    );
    safeText(g, 'Predicted Explosion', ax.px(6.15), ax.py(0.92), 23, 'anchor', {
      color: P.coral,
      a: explodeAlpha * 0.95,
      weight: 700,
    });
  }

  // Luminous cyan-gold beam piercing straight past the wall into Overparameterized space!
  if (tIgn > 0.005) {
    const beamT = Math.max(tIgn * 0.45, tGiant);
    // Horizontal golden-cyan breakthrough flare across the wall at y = s31ClassicalTest(S31_INTERP_X)
    const wallY = ax.py(s31ClassicalTest(S31_INTERP_X));
    const flareR = mix(8, 34, tIgn) * (1 - ease((tGiant - 0.6) / 0.4) * 0.55);
    drawRing(g, sxWall, wallY, flareR, P.cyan, {st: 2.6, a: tIgn * 0.72, glow: 14});

    // Overparameterized header on right
    safeText(g, 'Overparameterized', (sxWall + ax.x1) * 0.5, 110, 29, 'anchor', {
      color: P.cyan,
      a: tIgn * 0.98,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.cyan}}{d \\gg n}`, (sxWall + ax.x1) * 0.5, 148, 26, 'formula', {
      a: tIgn * 0.92,
    });

    // Sweeping luminous cyan-to-green modern test performance curve descending past d = n!
    drawClippedCurve(g, ax, s31ModernTest, {
      color: P.cyan,
      st: 5.0,
      a: clamp(beamT * 1.4) * mix(1, 0.45, tBetter),
      t: beamT,
      xMin: S31_INTERP_X,
      xMax: 11.7,
      glow: 18,
      main: true,
    });
    if (tBetter > 0.005) {
      drawClippedCurve(g, ax, s31ModernTest, {
        color: P.green,
        st: 5.0,
        a: tBetter,
        t: 1,
        xMin: S31_INTERP_X,
        xMax: 11.7,
        glow: 18,
        main: true,
      });
    }

    // Glowing leading beacon riding the tip of the beam
    const tipX = mix(S31_INTERP_X, 11.7, beamT);
    const tipY = ax.py(s31ModernTest(tipX));
    drawGlowDot(g, ax.px(tipX), tipY, 8.8, P.gold, {a: clamp(beamT * 2), glow: 20, main: true});
    drawRing(g, ax.px(tipX), tipY, 16, P.cyan, {st: 2.0, a: clamp(beamT * 1.6) * 0.78});

    // Scale milestones along x-axis: 10^3 -> 10^6 -> 10^9
    const scales: readonly [number, string, number][] = [
      [6.9, '10^{3}', 0.22],
      [9.3, '10^{6}', 0.52],
      [11.4, '10^{9}', 0.80],
    ];
    for (const [sxv, texStr, thr] of scales) {
      const sa = ease((beamT - thr) / 0.18);
      if (sa > 0.005) {
        g.tex(`\\textcolor{${P.lightCyan}}{${texStr}}`, ax.px(sxv), ax.y0 + 30, 26, 'formula', {
          a: sa * 0.96,
        });
      }
    }
  }

  // Flat zero training loss hugging the floor in Overparameterized regime
  if (tMem > 0.005) {
    g.line([sxWall, ax.y0 - 2, mix(sxWall, ax.px(11.7), tMem), ax.y0 - 2], P.green, 3.6, tMem * 0.95, false, true, true, 10);
    g.tex(`\\textcolor{${P.green}}{\\text{Train Loss} = 0}`, ax.px(9.1), ax.y0 - 28, 24, 'formula', {
      a: tMem * 0.94,
    });
  }

  // Better & better test error callout on the far right
  if (tBetter > 0.005) {
    safeText(g, 'Lower Test Error', ax.px(10.1), ax.py(s31ModernTest(10.1)) - 48, 26, 'anchor', {
      color: P.green,
      a: tBetter * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s32 · s32_interpolation_paradox_question (2347f + 180f hold, QUESTION #3)
// Upper/lower split comparison on the EXACT SAME 15 noisy training points:
//   - Top: violently oscillating coral Wiggly Interpolator (Train = 0, huge Test Error)
//   - Bottom: silky cyan-gold Smooth Interpolator (Train = 0, tiny Test Error)
// Keeps (960, 831) 100% open for the 180f #FFD43B countdown ring!
// ===========================================================================
function interpolationParadoxQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPara = on(b, 'paradox', 42);
  const tPoly = on(b, 'poly', 48);
  const tWig = on(b, 'wiggled', 54);
  const tLand = on(b, 'landmark', 44);
  const tFocus = on(b, 'focus', 52);
  const tInterp = on(b, 'interp', 50);
  const tDrop = on(b, 'dropped', 52);
  const tPuz = on(b, 'puzzle', 46);
  const tQ = on(b, 'question', 48);

  const axTop = createAxes2D({
    x0: 155,
    x1: 1435,
    y0: 385,
    y1: 115,
    xRange: [0, 1],
    yRange: [0, 1.15],
  });
  const axBot = createAxes2D({
    x0: 155,
    x1: 1435,
    y0: 735,
    y1: 465,
    xRange: [0, 1],
    yRange: [0, 1.15],
  });

  // --- TOP PANEL: Wiggly Interpolator ---
  const topA = Math.max(intro * 0.85, tPara);
  drawAxes2D(g, axTop, {
    a: topA,
    xTicks: [0.2, 0.5, 0.8],
    yTicks: [0.2, 0.6, 1.0],
    xFmt: () => '',
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });

  // Faint true function h*(x) dashed gold reference in top panel
  drawClippedCurve(g, axTop, s32TrueFn, {
    color: P.gold,
    st: 2.0,
    a: topA * 0.42,
    t: 1,
    xMin: 0.02,
    xMax: 0.98,
    dashed: true,
    glow: 0,
    main: false,
  });

  // Wiggly coral polynomial curve passing through ALL 15 points!
  const wigProg = Math.max(tPoly * 0.4, tWig);
  if (wigProg > 0.005) {
    drawClippedCurve(g, axTop, s32WigglyInterp, {
      steps: 220,
      color: P.coral,
      st: 3.8,
      a: wigProg * 0.98,
      t: wigProg,
      xMin: 0.03,
      xMax: 0.97,
      glow: 14,
      main: true,
    });
  }

  // Exact same 15 noisy training dots in top panel
  S32_PTS.forEach(([x, y], i) => {
    const da = topA * ease((b.frame - i * 3) / 22);
    if (da > 0.005) {
      drawGlowDot(g, axTop.px(x), axTop.py(y), 5.6, P.white, {a: da, glow: 8, core: P.gold, coreRatio: 0.55});
    }
  });

  safeText(g, 'Wiggly Interpolator', axTop.x0 + 18, axTop.y1 - 24, 26, 'anchor', {
    color: P.coral,
    a: Math.max(tPoly, tWig) * 0.96,
    align: 'left',
    weight: 700,
  });

  // Top right compact readout meter (x = 1495..1825, y = 135..375)
  const topMeterA = tWig;
  if (topMeterA > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\text{Train} = 0}`, 1510, 178, 26, 'formula', {
      a: topMeterA * 0.96,
      align: 'left',
    });
    safeText(g, 'Test Error', 1510, 232, 22, 'anchor', {
      color: P.gloss,
      a: topMeterA * 0.9,
      align: 'left',
    });
    const barW = 295 * topMeterA;
    g.gradRect([1510, 255, barW, 30], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1.5,
      a: topMeterA * 0.95,
      glow: 12,
      main: true,
    });
    safeText(g, 'Catastrophic', 1510, 312, 22, 'anchor', {
      color: P.coral,
      a: topMeterA * 0.95,
      align: 'left',
      weight: 700,
    });
  }

  // --- BOTTOM PANEL: Smooth Overparameterized Interpolator ---
  const botA = Math.max(tLand * 0.55, tFocus);
  if (botA > 0.005) {
    drawAxes2D(g, axBot, {
      a: botA,
      xTicks: [0.2, 0.5, 0.8],
      yTicks: [0.2, 0.6, 1.0],
      xFmt: () => '',
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.08,
      main: true,
    });

    // Subtle vertical alignment hints connecting 3 key points between top & bottom panels
    for (const idx of [2, 7, 12]) {
      const sx = axTop.px(S32_PTS[idx][0]);
      g.line([sx, axTop.y0 + 6, sx, axBot.y1 - 8], P.axis, 1.2, botA * 0.35, false, false, true);
    }

    // Same faint true function h*(x)
    drawClippedCurve(g, axBot, s32TrueFn, {
      color: P.gold,
      st: 2.0,
      a: botA * 0.46,
      t: 1,
      xMin: 0.02,
      xMax: 0.98,
      dashed: true,
      glow: 0,
      main: false,
    });

    // Silky cyan smooth interpolator gliding cleanly through ALL 15 identical points!
    const smProg = Math.max(tInterp * 0.5, tDrop);
    if (smProg > 0.005) {
      drawClippedCurve(g, axBot, s32SmoothInterp, {
        steps: 180,
        color: P.cyan,
        st: 4.2,
        a: smProg * 0.98,
        t: smProg,
        xMin: 0.03,
        xMax: 0.97,
        glow: 16,
        main: true,
      });
    }

    // Exact same 15 training points in bottom panel
    S32_PTS.forEach(([x, y]) => {
      drawGlowDot(g, axBot.px(x), axBot.py(y), 5.6, P.white, {a: botA, glow: 8, core: P.gold, coreRatio: 0.55});
    });

    safeText(g, 'Smooth Interpolator', axBot.x0 + 18, axBot.y1 - 24, 26, 'anchor', {
      color: P.cyan,
      a: botA * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Bottom right compact readout meter
  const botMeterA = tDrop;
  if (botMeterA > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\text{Train} = 0}`, 1510, 528, 26, 'formula', {
      a: botMeterA * 0.96,
      align: 'left',
    });
    safeText(g, 'Test Error', 1510, 582, 22, 'anchor', {
      color: P.gloss,
      a: botMeterA * 0.9,
      align: 'left',
    });
    g.gradRect([1510, 605, 48 * botMeterA, 30], P.cyan, P.green, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: botMeterA * 0.96,
      glow: 12,
      main: true,
    });
    safeText(g, 'Low', 1572, 620, 22, 'anchor', {
      color: P.green,
      a: botMeterA * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Central-right luminous gold tension question mark (zero overlap with (960, 831) countdown ring!)
  const qA = Math.max(tPuz * 0.45, tQ);
  if (qA > 0.005) {
    const qx = 1665;
    const qy = 425;
    drawRing(g, qx, qy, 52, P.gold, {st: 2.8, a: qA * 0.88, glow: 16, main: false});
    g.tex(`\\textcolor{${P.gold}}{?}`, qx, qy + 2, 66, 'question', {
      a: qA,
      glow: 14,
    });
    safeText(g, 'Same 15 Points', qx, 704, 22, 'anchor', {
      color: P.gold,
      a: qA * 0.9,
      weight: 700,
    });
  }
}

// ===========================================================================
// s33 · s33_model_wise_double_descent (2677f — ACT 4 HERO SPECTACLE)
// Full-screen Model-Wise Double Descent curve strictly aligned with Notes Fig. 8.10:
//   - Classical U-curve (left) -> sharp Interpolation Peak at d ≈ n ->
//   - Second Descent plunging BELOW the best classical model!
// ===========================================================================
function modelWiseDoubleDescent(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDD = on(b, 'doubleDesc', 48);
  const tPlot = on(b, 'plot', 50);
  const tFocus = on(b, 'focus', 52);
  const tBias = on(b, 'bias', 50);
  const tSpike = on(b, 'spike', 58);
  const tZero = on(b, 'zeroLoss', 48);
  const tScale = on(b, 'scaling', 60);
  const tSecond = on(b, 'second', 64);
  const tBelow = on(b, 'below', 52);

  const ax = createAxes2D({
    x0: 165,
    x1: 1755,
    y0: 785,
    y1: 130,
    xRange: [0, 12],
    yRange: [0, 1.05],
  });

  const axA = Math.max(intro * 0.85, tDD);
  drawAxes2D(g, ax, {
    a: axA,
    xTicks: [2.45, 5.0, 8.5, 11.5],
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    xFmt: () => '',
    yFmt: (v) => v.toFixed(2),
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Test Error', ax.x0, ax.y1 - 40, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
    align: 'center',
  });
  safeText(g, '# Parameters', (ax.x0 + ax.x1) * 0.5, ax.y0 + 54, 26, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
  });

  // Archival Notes reference (subtle top-right source role)
  safeText(g, 'CS229 Notes Fig. 8.10', ax.x1, 96, 19, 'source', {
    color: P.gloss,
    a: Math.max(tPlot, tFocus) * 0.78,
    align: 'right',
  });

  const sxPeak = ax.px(S33_PEAK_X);
  const sxOpt = ax.px(S33_CLASSICAL_OPT_X);
  const syClassMin = ax.py(s33TestError(S33_CLASSICAL_OPT_X));

  // Soft vertical regime backdrops (g.gradRect, st: 0)
  if (tFocus > 0.005) {
    g.gradRect([ax.x0 + 2, ax.y1 + 6, sxPeak - ax.x0 - 2, ax.y0 - ax.y1 - 8], P.blue, P.bg, {
      dir: 'y',
      line: P.blue,
      st: 0,
      a: tFocus * 0.15,
      main: false,
    });
  }
  if (tScale > 0.005) {
    g.gradRect([sxPeak, ax.y1 + 6, ax.x1 - sxPeak, ax.y0 - ax.y1 - 8], P.cyan, P.bg, {
      dir: 'x',
      line: P.cyan,
      st: 0,
      a: tScale * 0.17,
      main: false,
    });
  }

  // Interpolation threshold vertical beam at d ≈ n
  if (tSpike > 0.005) {
    g.line([sxPeak, ax.y0, sxPeak, ax.y1 + 10], P.coral, 2.6, tSpike * 0.85, false, true, true, 12);
    g.tex(`\\textcolor{${P.coral}}{d \\approx n}`, sxPeak, ax.y0 + 30, 26, 'formula', {
      a: tSpike * 0.96,
    });
  }

  // Dashed green Training Error dropping cleanly to 0 at d ≈ n and staying pinned at 0
  if (tZero > 0.005) {
    const trEnd = mix(S33_PEAK_X, 11.75, tScale);
    drawClippedCurve(g, ax, s33TrainError, {
      color: P.green,
      st: 3.0,
      a: tZero * 0.88,
      t: tZero,
      xMin: 0.2,
      xMax: trEnd,
      dashed: true,
      glow: 8,
      main: false,
    });
    drawGlowDot(g, sxPeak, ax.py(0), 7.5, P.green, {a: tZero, glow: 12});
    g.tex(`\\textcolor{${P.green}}{\\text{Train Error} = 0}`, ax.px(7.9), ax.y0 - 28, 24, 'formula', {
      a: tScale * 0.9,
    });
  }

  // 1) Classical U-Curve segment (d in [0.22, 3.6] -> rises to peak 5.0 at tSpike)
  const leftProg = Math.max(tDD * 0.25, tFocus * 0.72, tBias);
  if (leftProg > 0.005) {
    const leftEnd = mix(3.35, S33_PEAK_X, tSpike);
    drawClippedCurve(g, ax, s33TestError, {
      steps: 110,
      color: P.cyan,
      st: 4.8,
      a: leftProg,
      t: leftProg,
      xMin: 0.22,
      xMax: leftEnd,
      glow: 16,
      main: true,
    });

    // Highlight coral flare right near the interpolation peak [4.1, 5.0]
    if (tSpike > 0.005) {
      drawClippedCurve(g, ax, s33TestError, {
        steps: 44,
        color: P.coral,
        st: 5.2,
        a: tSpike * 0.95,
        t: tSpike,
        xMin: 4.05,
        xMax: S33_PEAK_X,
        glow: 18,
        main: true,
      });
      drawGlowDot(g, sxPeak, ax.py(S33_PEAK_Y), 8.5, P.coral, {a: tSpike, glow: 20, main: true});
      safeText(g, 'Interpolation Peak', sxPeak + 24, ax.py(S33_PEAK_Y) + 4, 27, 'anchor', {
        color: P.coral,
        a: tSpike * 0.98,
        align: 'left',
        weight: 700,
      });
    }

    // Classical minimum golden anchor
    const optA = ease((leftProg - 0.3) / 0.45);
    if (optA > 0.005) {
      drawGlowDot(g, sxOpt, syClassMin, 8.2, P.gold, {a: optA, glow: 16, main: true});
      drawRing(g, sxOpt, syClassMin, 14.5, P.white, {st: 1.8, a: optA * 0.78});
      safeText(g, 'Classical U-Curve', sxOpt, ax.y1 + 30, 27, 'anchor', {
        color: P.gold,
        a: optA * 0.96,
        weight: 700,
      });
    }
  }

  // 2) Second Descent sweeping past the peak (d in [5.0, 11.75]) and plunging BELOW classical best!
  const rightProg = Math.max(tScale * 0.38, tSecond);
  if (rightProg > 0.005) {
    // Soft luminous area fill under the second descent valley
    drawCurveBand(g, ax, s33TestError, () => 0, {
      steps: 64,
      fill: P.cyan,
      fill2: P.bg,
      a: rightProg,
      fillAlpha: 0.16,
      t: rightProg,
      xMin: S33_PEAK_X,
      xMax: 11.75,
    });

    // Coral crest descending smoothly into luminous cyan-green second valley
    drawClippedCurve(g, ax, s33TestError, {
      steps: 110,
      color: P.cyan,
      st: 5.2,
      a: rightProg,
      t: rightProg,
      xMin: S33_PEAK_X,
      xMax: 11.75,
      glow: 18,
      main: true,
    });
    if (tBelow > 0.005) {
      drawClippedCurve(g, ax, s33TestError, {
        steps: 64,
        color: P.green,
        st: 5.2,
        a: tBelow * 0.95,
        t: tBelow,
        xMin: 7.4,
        xMax: 11.75,
        glow: 18,
        main: true,
      });
    }

    safeText(g, 'Second Descent', ax.px(9.15), syClassMin - 34, 30, 'anchor', {
      color: P.green,
      a: tSecond * 0.98,
      weight: 700,
    });
  }

  // Horizontal golden dashed baseline from Classical Best showing Second Descent dips BELOW it!
  if (tBelow > 0.005) {
    const endX = mix(sxOpt, ax.px(11.6), tBelow);
    g.line([sxOpt, syClassMin, endX, syClassMin], P.gold, 2.0, tBelow * 0.72, false, false, true, 6);

    const bestModX = ax.px(11.45);
    const bestModY = ax.py(s33TestError(11.45));
    drawGlowDot(g, bestModX, bestModY, 9.0, P.green, {a: tBelow, glow: 20, main: true});
    drawRing(g, bestModX, bestModY, 16, P.white, {st: 2.0, a: tBelow * 0.8});

    // Crisp vertical downward gain arrow between Classical Best level and Modern Best
    g.line([bestModX - 36, syClassMin + 4, bestModX - 36, bestModY - 4], P.green, 2.6, tBelow * 0.92, true, false, false, 8);
    safeText(g, 'Better than Classical', bestModX - 52, (syClassMin + bestModY) * 0.5, 22, 'anchor', {
      color: P.green,
      a: tBelow * 0.94,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s34 · s34_sample_wise_double_descent (2711f)
// Strictly aligned with CS229 Notes Fig. 8.11 (d = 500, sigma = 0.5, ||theta*||_2 = 1):
//   - Unregularized coral risk climbs and spikes sharply right at n = d = 500!
//   - Optimally tuned bright green Ridge curve erases the spike completely!
// ===========================================================================
function sampleWiseDoubleDescent(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSW = on(b, 'sampleWise', 46);
  const tDim = on(b, 'dim500', 48);
  const tNoise = on(b, 'noise', 46);
  const tFocus = on(b, 'focus', 48);
  const tUnreg = on(b, 'unreg', 56);
  const tSpike = on(b, 'spike', 58);
  const tDiscard = on(b, 'discard', 46);
  const tRidge = on(b, 'ridge', 64);

  const ax = createAxes2D({
    x0: 185,
    x1: 1745,
    y0: 780,
    y1: 150,
    xRange: [0, 1000],
    yRange: [0, 3.0],
  });

  const axA = Math.max(intro * 0.85, tSW);
  drawAxes2D(g, ax, {
    a: axA,
    xTicks: [0, 200, 400, 500, 600, 800, 1000],
    yTicks: [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Test Risk', ax.x0 - 16, ax.y1 - 28, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
    align: 'right',
  });
  safeText(g, 'Num Samples n', (ax.x0 + ax.x1) * 0.5, ax.y0 + 58, 25, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
  });

  // Clean single-call parameter header in upper-right clear space
  const specA = Math.max(tDim, tNoise);
  if (specA > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{d = 500},\\;\\textcolor{${P.lightCyan}}{\\sigma = 0.5},\\;\\textcolor{${P.white}}{\\|\\theta^*\\|_2 = 1}`,
      ax.x1,
      118,
      27,
      'formula',
      {a: specA * 0.96, align: 'right'},
    );
  }
  safeText(g, 'CS229 Notes Fig. 8.11', ax.x0 + 18, 118, 19, 'source', {
    color: P.gloss,
    a: axA * 0.78,
    align: 'left',
  });

  // Vertical dashed threshold at n = d = 500
  const sx500 = ax.px(S34_D);
  if (tDim > 0.005) {
    g.line([sx500, ax.y0, sx500, ax.y1 + 6], P.gold, 2.2, tDim * 0.72, false, false, true, 8);
    g.tex(`\\textcolor{${P.gold}}{n = d = 500}`, sx500 + 16, ax.y1 + 26, 25, 'formula', {
      a: tDim * 0.94,
      align: 'left',
    });
  }

  // Faint dashed intuition curve ("more data should always reduce error") fading once Ridge appears
  if (tFocus > 0.005) {
    const naiveA = tFocus * (1 - tRidge * 0.82) * 0.5;
    drawClippedCurve(g, ax, s34NaiveIntuition, {
      color: P.gloss,
      st: 2.2,
      a: naiveA,
      t: tFocus,
      xMin: 15,
      xMax: 990,
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  // Unregularized coral curve spiking dramatically right at n = 500!
  const unregProg = Math.max(tUnreg * 0.45, tSpike);
  if (unregProg > 0.005) {
    // Soft coral-to-green erased-peak band once Optimal Ridge enters!
    if (tRidge > 0.005) {
      drawCurveBand(g, ax, s34UnregRisk, s34OptimalRidgeRisk, {
        steps: 80,
        fill: P.coral,
        fill2: P.green,
        a: tRidge,
        fillAlpha: 0.19,
        t: tRidge,
        xMin: 20,
        xMax: 990,
      });
    }

    drawClippedCurve(g, ax, s34UnregRisk, {
      steps: 200,
      color: P.coral,
      st: 4.5,
      a: unregProg * mix(1, 0.85, tRidge),
      t: unregProg,
      xMin: 0,
      xMax: 1000,
      glow: 15,
      main: true,
    });

    const peakDotA = ease((unregProg - 0.45) / 0.35);
    if (peakDotA > 0.005) {
      drawGlowDot(g, sx500, ax.py(s34UnregRisk(S34_D)), 8.2, P.coral, {a: peakDotA, glow: 18});
      safeText(g, 'Unregularized Peak', sx500 - 82, ax.py(2.68), 26, 'anchor', {
        color: P.coral,
        a: peakDotA * 0.96,
        align: 'right',
        weight: 700,
      });
    }
  }

  // Brief clear visual proof that discarding points near n ~ 465 lowers error (n=465 -> n=330)
  const discardWin = tDiscard * (1 - ease(tRidge * 1.4));
  if (discardWin > 0.005) {
    const nHi = 460;
    const nLo = 300;
    const xHi = ax.px(nHi);
    const yHi = ax.py(s34UnregRisk(nHi));
    const xLo = ax.px(nLo);
    const yLo = ax.py(s34UnregRisk(nLo));
    drawGlowDot(g, xHi, yHi, 7.5, P.orange, {a: discardWin, glow: 14});
    drawGlowDot(g, xLo, yLo, 7.5, P.cyan, {a: discardWin, glow: 14});
    g.bezier([xHi - 10, yHi - 8], [xHi - 85, yHi - 75], [xLo + 65, yLo - 55], [xLo + 10, yLo - 8], P.gold, {
      st: 2.8,
      a: discardWin * 0.95,
      t: tDiscard,
      arrow: true,
      glow: 10,
    });
    safeText(g, 'Fewer Points', (xHi + xLo) * 0.5 - 12, Math.min(yHi, yLo) - 54, 22, 'anchor', {
      color: P.gold,
      a: discardWin * 0.94,
      weight: 700,
    });
  }

  // Optimal Ridge bright green smooth monotone curve erasing the spike completely!
  if (tRidge > 0.005) {
    drawClippedCurve(g, ax, s34OptimalRidgeRisk, {
      steps: 140,
      color: P.green,
      st: 5.0,
      a: tRidge,
      t: tRidge,
      xMin: 15,
      xMax: 990,
      glow: 18,
      main: true,
    });

    const opt500Y = ax.py(s34OptimalRidgeRisk(S34_D));
    drawGlowDot(g, sx500, opt500Y, 8.5, P.green, {a: tRidge, glow: 16, main: true});
    drawRing(g, sx500, opt500Y, 15, P.white, {st: 1.8, a: tRidge * 0.78});

    const ridgeLblX = ax.px(825);
    const ridgeLblY = ax.py(1.12);
    const ridgeCurveY = ax.py(s34OptimalRidgeRisk(825));
    g.line([ridgeLblX, ridgeLblY + 56, ridgeLblX, ridgeCurveY - 8], P.green, 2.0, tRidge * 0.78, true, false, false, 6);
    safeText(g, 'Optimal Ridge', ridgeLblX, ridgeLblY, 28, 'anchor', {
      color: P.green,
      a: tRidge * 0.98,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.green}}{\\lambda^*(n)}`, ridgeLblX, ridgeLblY + 36, 26, 'formula', {
      a: tRidge * 0.92,
    });
  }
}

// ===========================================================================
// s35 · s35_norm_vs_parameter_count (2430f)
// 3-panel synchronized triptych aligned with Notes Fig. 8.12 (Fashion-MNIST, n = 500):
//   Left:   Test Error vs. # Params  (double descent peak at d = 500)
//   Middle: ||theta||_2 vs. # Params (weight norm spikes identically at d = 500, then shrinks!)
//   Right:  Test Error vs. Norm      (double descent collapses into one clean monotone curve!)
// ===========================================================================
function normVsParameterCount(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLeft = on(b, 'leftPanel', 52);
  const tMid = on(b, 'middlePanel', 52);
  const tSpike = on(b, 'normSpike', 56);
  const tShrink = on(b, 'shrinks', 56);
  const tRight = on(b, 'rightPanel', 56);
  const tVanish = on(b, 'vanishes', 52);

  const axL = createAxes2D({x0: 100, x1: 580, y0: 745, y1: 235, xRange: [0, 1000], yRange: [0, 1.05]});
  const axM = createAxes2D({x0: 715, x1: 1195, y0: 745, y1: 235, xRange: [0, 1000], yRange: [0, 1.05]});
  const axR = createAxes2D({x0: 1330, x1: 1810, y0: 745, y1: 235, xRange: [0, 1.0], yRange: [0, 1.05]});

  safeText(g, 'Fashion-MNIST, n = 500 · Notes Fig. 8.12', 1810, 102, 19, 'source', {
    color: P.gloss,
    a: Math.max(intro * 0.7, tLeft) * 0.82,
    align: 'right',
  });

  // --- PANEL 1 (LEFT): Test Error vs. # Params ---
  const lA = Math.max(intro * 0.82, tLeft);
  drawAxes2D(g, axL, {
    a: lA,
    xTicks: [0, 500, 1000],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  safeText(g, 'vs. # Params', (axL.x0 + axL.x1) * 0.5, 178, 27, 'anchor', {
    color: P.cyan,
    a: lA * 0.96,
    weight: 700,
  });
  safeText(g, 'Test Error', axL.x0 + 10, axL.y1 - 24, 21, 'anchor', {
    color: P.gloss,
    a: lA * 0.86,
    align: 'left',
  });
  safeText(g, '# Params d', (axL.x0 + axL.x1) * 0.5, axL.y0 + 58, 22, 'anchor', {
    color: P.gloss,
    a: lA * 0.86,
  });

  g.line([axL.px(S35_N), axL.y0, axL.px(S35_N), axL.y1 + 6], P.coral, 2.0, lA * 0.65, false, false, true);
  if (tLeft > 0.005) {
    drawClippedCurve(g, axL, s35ErrorVsD, {
      steps: 110,
      color: P.cyan,
      st: 4.0,
      a: tLeft,
      t: tLeft,
      xMin: 20,
      xMax: 985,
      glow: 12,
      main: true,
    });
    drawGlowDot(g, axL.px(S35_N), axL.py(s35ErrorVsD(S35_N)), 7.2, P.coral, {
      a: ease((tLeft - 0.45) / 0.35),
      glow: 14,
    });
  }

  // --- PANEL 2 (MIDDLE): ||theta||_2 vs. # Params ---
  const mA = Math.max(intro * 0.28, tMid);
  drawAxes2D(g, axM, {
    a: mA,
    xTicks: [0, 500, 1000],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  safeText(g, 'Weight Norm Peak', (axM.x0 + axM.x1) * 0.5, 178, 27, 'anchor', {
    color: P.gold,
    a: mA * 0.96,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gold}}{\\|\\hat{\\theta}\\|_2}`, axM.x0 + 10, axM.y1 - 24, 24, 'formula', {
    a: mA * 0.92,
    align: 'left',
  });
  safeText(g, '# Params d', (axM.x0 + axM.x1) * 0.5, axM.y0 + 58, 22, 'anchor', {
    color: P.gloss,
    a: mA * 0.86,
  });

  if (mA > 0.005) {
    g.line([axM.px(S35_N), axM.y0, axM.px(S35_N), axM.y1 + 6], P.coral, 2.0, mA * 0.65, false, false, true);
  }
  const normDrawT = Math.max(tMid * 0.45, tSpike);
  if (normDrawT > 0.005) {
    const normEndD = mix(S35_N, 985, tShrink);
    drawClippedCurve(g, axM, s35NormVsD, {
      steps: 110,
      color: P.gold,
      st: 4.2,
      a: normDrawT,
      t: normDrawT,
      xMin: 20,
      xMax: Math.max(520, normEndD),
      glow: 14,
      main: true,
    });
    drawGlowDot(g, axM.px(S35_N), axM.py(s35NormVsD(S35_N)), 7.6, P.coral, {
      a: tSpike,
      glow: 16,
    });
  }

  // Synchronized lockstep probe sweeping d = 100 -> 500 -> 920 across Left & Middle panels!
  const sweepP = ease((b.frame - cueFrame(b, 'normSpike')) / 460);
  if (tSpike > 0.005) {
    const dProbe = mix(120, 920, sweepP);
    const eVal = s35ErrorVsD(dProbe);
    const nVal = s35NormVsD(dProbe);
    drawProbe2D(g, axL, dProbe, eVal, {a: tSpike * 0.9, vProgress: 1, color: P.gold, glow: 10});
    drawProbe2D(g, axM, dProbe, nVal, {a: tSpike * 0.9, vProgress: 1, color: P.gold, glow: 10});

    // Subtle green badge marking the post-peak overparameterized point (d = 920: smaller norm, lower error!)
    if (tShrink > 0.005) {
      drawGlowDot(g, axL.px(920), axL.py(s35ErrorVsD(920)), 7.5, P.green, {a: tShrink, glow: 14});
      drawGlowDot(g, axM.px(920), axM.py(s35NormVsD(920)), 7.5, P.green, {a: tShrink, glow: 14});
    }
  }

  // --- PANEL 3 (RIGHT): Test Error vs. Norm (Double Descent Collapses!) ---
  const rA = Math.max(intro * 0.2, tRight);
  drawAxes2D(g, axR, {
    a: rA,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  safeText(g, 'vs. Norm', (axR.x0 + axR.x1) * 0.5, 178, 27, 'anchor', {
    color: P.green,
    a: rA * 0.96,
    weight: 700,
  });
  safeText(g, 'Test Error', axR.x0 + 10, axR.y1 - 24, 21, 'anchor', {
    color: P.gloss,
    a: rA * 0.86,
    align: 'left',
  });
  g.tex(`\\textcolor{${P.gold}}{\\|\\hat{\\theta}\\|_2}`, (axR.x0 + axR.x1) * 0.5, axR.y0 + 58, 25, 'formula', {
    a: rA * 0.92,
  });

  if (tRight > 0.005) {
    // Connecting arrow from Middle panel -> Right panel showing horizontal axis transform
    g.bezier([1210, 480], [1255, 455], [1275, 455], [1312, 480], P.gold, {
      st: 3.0,
      a: tRight * 0.9,
      t: tRight,
      arrow: true,
      glow: 10,
    });

    const rightCurveT = Math.max(tRight * 0.55, tVanish);
    drawClippedCurve(g, axR, s35ErrorVsNorm, {
      steps: 100,
      color: P.green,
      st: 4.5,
      a: rightCurveT,
      t: rightCurveT,
      xMin: 0.08,
      xMax: 0.96,
      glow: 16,
      main: true,
    });

    // Plot the folded points: d=500 peak lands at high norm (coral), d=920 folds BACK to low norm (green)!
    if (tVanish > 0.005) {
      const nPeak = s35NormVsD(S35_N);
      const nOver = s35NormVsD(920);
      drawGlowDot(g, axR.px(nPeak), axR.py(s35ErrorVsNorm(nPeak)), 8.0, P.coral, {a: tVanish, glow: 16});
      drawGlowDot(g, axR.px(nOver), axR.py(s35ErrorVsNorm(nOver)), 8.2, P.green, {a: tVanish, glow: 16});
      // Curved fold-back arrow inside Panel 3 from high-norm peak back down to overparameterized low-norm minimum
      g.bezier(
        [axR.px(nPeak) - 12, axR.py(s35ErrorVsNorm(nPeak)) + 16],
        [axR.px(0.68), axR.py(0.66)],
        [axR.px(0.45), axR.py(0.44)],
        [axR.px(nOver) + 14, axR.py(s35ErrorVsNorm(nOver)) - 10],
        P.cyan,
        {st: 2.8, a: tVanish * 0.92, t: tVanish, arrow: true, glow: 10},
      );
      safeText(g, 'Monotone', axR.px(0.55), axR.py(0.84), 24, 'anchor', {
        color: P.green,
        a: tVanish * 0.96,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s36 · s36_implicit_regularization_optimizers (2805f — 3D CINEMA STAGE #1)
// Overparameterized 3D parabolic loss trough with a glowing 1D Zero-Loss Manifold
// (X theta = y). Gradient descent initialized at 0 moves orthogonally along the
// shortest path to the minimum L2-norm green interpolator X^+ y (Implicit Bias)!
// ===========================================================================
function implicitRegularizationOptimizers(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tImp = on(b, 'implicit', 50);
  const tMany = on(b, 'manyMin', 54);
  const tWig = on(b, 'wiggle', 50);
  const tNoPen = on(b, 'noPenalty', 48);
  const tGD = on(b, 'gdZero', 68);
  const tPinv = on(b, 'pinv', 48);

  // Smooth deterministic 3D camera glide settling completely before f = 1400 (0 shimmer on stableFrames!)
  const orbitT = ease(clamp((b.frame - 60) / 1180));
  const cam = makeCam3D({
    yaw: mix(-0.72, -0.52, orbitT),
    pitch: mix(0.40, 0.44, orbitT),
    dist: 6.2,
    cx: 950,
    cy: 465,
    scale: 1120,
    target: [0.35, 0.45, 0.35],
    lightDir: [0.45, -0.55, 0.70],
  });

  const stageA = Math.max(intro * 0.85, tImp);

  // 1) 3D base parameter plane grid (z = 0) & axes
  drawGrid3D(g, cam, {
    xRange: [-1.8, 2.5],
    yRange: [-1.15, 2.15],
    z: 0,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: stageA * 0.24,
    borderAlpha: stageA * 0.52,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 2.5],
    yRange: [-1.15, 2.15],
    zRange: [0, 1.45],
    origin: [-1.8, -1.15, 0],
    ticks: 4,
    color: P.gloss,
    a: stageA * 0.72,
    st: 2.0,
    main: true,
  });

  // Axis symbol labels projected cleanly into 2D
  const pTh1 = cam.project([2.65, -1.15, 0]);
  const pTh2 = cam.project([-1.8, 2.3, 0]);
  const pLoss = cam.project([-1.8, -1.15, 1.6]);
  if (pTh1.visible) g.tex(`\\theta_1`, pTh1.x, Math.min(845, pTh1.y), 26, 'formula', {color: P.gloss, a: stageA * 0.9});
  if (pTh2.visible) g.tex(`\\theta_2`, pTh2.x, Math.min(845, pTh2.y), 26, 'formula', {color: P.gloss, a: stageA * 0.9});
  if (pLoss.visible) g.tex(`L(\\theta)`, pLoss.x, Math.max(84, pLoss.y - 12), 26, 'formula', {color: P.gloss, a: stageA * 0.9});

  // 2) Sweeping 3D parabolic loss trough L(theta) = 0.58 * (a*theta1 + b*theta2 - c)^2
  drawSurface3D(g, cam, (u, v) => Math.min(1.42, s36LossSurface(u, v) * 0.78), [-1.7, 2.4], [-1.08, 2.08], {
    nu: 26,
    nv: 26,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: stageA * 0.42,
    shadeStrength: 0.55,
    zClip: [0, 1.42],
    yMaxScreen: 850,
    main: true,
  });

  // 3) Glowing Zero-Loss Manifold line (X theta = y) along the valley floor (z = 0.015)
  const maniA = Math.max(tImp * 0.4, tMany);
  if (maniA > 0.005) {
    const manifoldPts: Vec3[] = [];
    for (let i = 0; i <= 44; i++) {
      const s = mix(-2.1, 2.1, i / 44);
      const [u, v] = s36ManifoldPt(s);
      if (u >= -1.7 && u <= 2.4 && v >= -1.08 && v <= 2.08) {
        manifoldPts.push([u, v, 0.02]);
      }
    }
    drawCurve3D(g, cam, manifoldPts, P.gold, {st: 4.4, a: maniA * 0.96, glow: 16, main: true});

    const pManiLbl = cam.project([...s36ManifoldPt(1.35), 0.14]);
    if (pManiLbl.visible) {
      safeText(g, 'Zero-Loss Manifold', pManiLbl.x - 16, pManiLbl.y - 54, 26, 'anchor', {
        color: P.gold,
        a: maniA * 0.96,
        align: 'center',
        weight: 700,
      });
    }
  }

  // 4) Multiple global minima along the zero-loss floor: far coral (wiggly) vs green min-norm (smooth)
  if (tWig > 0.005) {
    const badOffsets = [-1.45, -0.92, 0.98, 1.48];
    for (const s of badOffsets) {
      const [u, v] = s36ManifoldPt(s);
      const pr = cam.project([u, v, 0.03]);
      if (pr.visible) {
        drawGlowDot(g, pr.x, pr.y, 7.2, P.coral, {a: tWig * 0.95, glow: 14});
      }
    }
    const pBad = cam.project([...s36ManifoldPt(-1.45), 0.03]);
    if (pBad.visible) {
      g.line([pBad.x + 6, pBad.y + 8, pBad.x + 76, pBad.y + 136], P.coral, 1.8, tWig * 0.72);
      safeText(g, 'High Norm · Wiggly', pBad.x + 86, pBad.y + 144, 22, 'anchor', {
        color: P.coral,
        a: tWig * 0.96,
        align: 'left',
        weight: 700,
      });
    }
  }

  // 5) Concentric Euclidean norm circles centered at origin (0, 0, 0) kissing the manifold at S36_MIN_NORM!
  const minR = Math.hypot(S36_MIN_NORM[0], S36_MIN_NORM[1]);
  const gdProg = Math.max(tNoPen * 0.25, tGD);
  if (gdProg > 0.005) {
    // Expand norm rings cleanly up to minR
    for (const frac of [0.45, 0.72, 1.0]) {
      const r = minR * frac * ease(clamp(gdProg * 1.25));
      if (r < 0.05) continue;
      const ring3D: Vec3[] = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        ring3D.push([Math.cos(th) * r, Math.sin(th) * r, 0.012]);
      }
      drawCurve3D(g, cam, ring3D, frac === 1.0 ? P.green : P.lightCyan, {
        st: frac === 1.0 ? 2.6 : 1.5,
        a: gdProg * (frac === 1.0 ? 0.88 : 0.42),
        dashed: frac < 1.0,
        glow: frac === 1.0 ? 10 : 0,
      });
    }

    // Origin theta_0 = 0 dot
    const pOrig = cam.project([0, 0, 0.02]);
    const pOrigSurface = cam.project([0, 0, Math.min(1.55, s36LossSurface(0, 0) * 0.82)]);
    if (pOrig.visible) {
      drawGlowDot(g, pOrig.x, pOrig.y, 7.5, P.gold, {a: gdProg, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{\\theta_0 = 0}`, pOrig.x - 24, pOrig.y + 26, 25, 'formula', {
        a: gdProg * 0.96,
        align: 'right',
      });
    }
    if (pOrig.visible && pOrigSurface.visible) {
      g.line([pOrig.x, pOrig.y, pOrigSurface.x, pOrigSurface.y], P.gold, 1.8, gdProg * 0.55, false, false, true);
    }

    // Orthogonal Gradient Descent trajectory sliding straight down the parabolic trough from (0,0) -> S36_MIN_NORM!
    const trajT = tGD;
    if (trajT > 0.005) {
      const steps = 42;
      const surfPath: Vec3[] = [];
      const floorPath: Vec3[] = [];
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * trajT;
        const px = mix(0, S36_MIN_NORM[0], u);
        const py = mix(0, S36_MIN_NORM[1], u);
        surfPath.push([px, py, Math.min(1.55, s36LossSurface(px, py) * 0.82) + 0.03]);
        floorPath.push([px, py, 0.02]);
      }
      drawCurve3D(g, cam, floorPath, P.cyan, {st: 2.6, a: trajT * 0.72, dashed: true, glow: 6});
      drawCurve3D(g, cam, surfPath, P.cyan, {st: 4.8, a: trajT * 0.98, glow: 18, main: true});

      const curX = mix(0, S36_MIN_NORM[0], trajT);
      const curY = mix(0, S36_MIN_NORM[1], trajT);
      const prCur = cam.project([curX, curY, Math.min(1.55, s36LossSurface(curX, curY) * 0.82) + 0.04]);
      if (prCur.visible) {
        drawGlowDot(g, prCur.x, prCur.y, 9.0, P.green, {a: trajT, glow: 20, main: true});
      }
    }

    // Glowing Green Minimum-Norm Target Point
    const pMin = cam.project([S36_MIN_NORM[0], S36_MIN_NORM[1], 0.035]);
    if (pMin.visible) {
      const targetA = Math.max(tWig * 0.65, tGD);
      drawGlowDot(g, pMin.x, pMin.y, 9.2, P.green, {a: targetA, glow: 20, main: true});
      drawRing(g, pMin.x, pMin.y, 17, P.white, {st: 2.0, a: targetA * 0.85});
      g.line([pMin.x + 14, pMin.y - 12, pMin.x + 185, pMin.y - 145], P.green, 2.0, targetA * 0.78);
      safeText(g, 'Min Norm · Smooth', pMin.x + 195, pMin.y - 150, 25, 'anchor', {
        color: P.green,
        a: targetA * 0.98,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Crisp top-left Implicit Bias anchor + top-right Moore-Penrose pseudoinverse theorem
  safeText(g, 'Implicit Bias', 120, 108, 30, 'anchor', {
    color: P.cyan,
    a: tImp * 0.96,
    align: 'left',
    weight: 700,
  });

  if (tPinv > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\hat{\\theta}_{\\mathrm{GD}}} = \\arg\\min_{X\\theta = y} \\|\\theta\\|_2 = \\textcolor{${P.gold}}{X^{+} y}`,
      1805,
      115,
      32,
      'formula',
      {a: clamp(tPinv * 1.8), align: 'right', write: tPinv},
    );
  }
}

// ===========================================================================
// s37 · s37_flat_minima_and_sgd_knobs (2944f — 3D CINEMA STAGE #2)
// Twin-valley 3D loss landscape (Notes Figs. 9.1 & 9.2):
//   - Left: narrow coral Sharp Minimum (tiny test distribution shift -> cliff!)
//   - Right: wide cyan-green Flat Minimum (same shift -> stays near zero!)
//   - SGD Noise particle bounces out of the sharp canyon and settles in the flat basin!
// ===========================================================================
function flatMinimaAndSgdKnobs(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLev = on(b, 'levers', 48);
  const tSame = on(b, 'sameLoss', 50);
  const tFocus = on(b, 'focus', 52);
  const tInit = on(b, 'initScale', 50);
  const tKnobs = on(b, 'knobs', 56);
  const tFlat = on(b, 'flatter', 74);
  const tLip = on(b, 'lipschitz', 48);

  // Locked 3D camera after smooth opening settle (by f = 420, 0 shimmer on all stableFrames!)
  const camSettle = ease(clamp(b.frame / 420));
  const cam = makeCam3D({
    yaw: mix(-0.14, -0.08, camSettle),
    pitch: mix(0.32, 0.36, camSettle),
    dist: 5.4,
    cx: 960,
    cy: 475,
    scale: 1180,
    target: [-0.05, 0, 0.45],
    lightDir: [0.35, -0.55, 0.76],
  });

  const stageA = Math.max(intro * 0.85, tLev);

  // 1) 3D base grid at L = 0
  drawGrid3D(g, cam, {
    xRange: [-2.55, 2.65],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.65,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.axis,
    a: stageA * 0.22,
    borderAlpha: stageA * 0.45,
    st: 1.0,
    main: true,
  });

  // 2) Twin-valley 3D Loss Landscape (Sharp left valley + Flat right basin)
  drawSurface3D(g, cam, s37Surface3D, [-2.5, 2.6], [-1.05, 1.05], {
    nu: 44,
    nv: 18,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.6,
    a: stageA * 0.46,
    shadeStrength: 0.56,
    zClip: [0, 1.55],
    yMaxScreen: 855,
    main: true,
  });

  // Crisp glowing front cross-section silhouette along v = 0 (makes both valleys unmistakable!)
  const trainSlice: Vec3[] = [];
  for (let i = 0; i <= 120; i++) {
    const u = mix(-2.45, 2.55, i / 120);
    trainSlice.push([u, 0, s37Profile1D(u) + 0.015]);
  }
  drawCurve3D(g, cam, trainSlice, P.cyan, {st: 4.2, a: stageA * 0.96, glow: 14, main: true});

  // Highlight Sharp Minimum (coral) vs Flat Minimum (green) at L_train = 0
  const pSharp0 = cam.project([S37_SHARP_X, 0, 0.02]);
  const pFlat0 = cam.project([S37_FLAT_X, 0, 0.02]);
  if (pSharp0.visible && pFlat0.visible) {
    const minA = Math.max(stageA * 0.75, tSame);
    drawGlowDot(g, pSharp0.x, pSharp0.y, 8.2, P.coral, {a: minA, glow: 16, main: true});
    drawGlowDot(g, pFlat0.x, pFlat0.y, 8.8, P.green, {a: minA, glow: 16, main: true});
    if (tSame > 0.005) {
      drawRing(g, pSharp0.x, pSharp0.y, 15, P.white, {st: 1.8, a: tSame * 0.75});
      drawRing(g, pFlat0.x, pFlat0.y, 15, P.white, {st: 1.8, a: tSame * 0.75});
      g.tex(`\\textcolor{${P.gloss}}{L_{\\text{train}} = 0}`, (pSharp0.x + pFlat0.x) * 0.5 - 40, Math.max(pSharp0.y, pFlat0.y) + 52, 25, 'formula', {
        a: tSame * 0.9,
      });
    }

    safeText(g, 'Sharp Minimum', pSharp0.x, 128, 28, 'anchor', {
      color: P.coral,
      a: minA * 0.96,
      weight: 700,
    });
    safeText(g, 'Flat Minimum', pFlat0.x + 24, 128, 28, 'anchor', {
      color: P.green,
      a: minA * 0.96,
      weight: 700,
    });
  }

  // 3) Shifted Test Loss curve (gold dashed curve shifted by delta_theta = +0.26!)
  const shiftT = Math.max(tFocus, tInit);
  if (shiftT > 0.005) {
    const delta = 0.28 * shiftT;
    const testSlice: Vec3[] = [];
    for (let i = 0; i <= 110; i++) {
      const u = mix(-2.35, 2.45, i / 110);
      testSlice.push([u, 0, s37Profile1D(u - delta) + 0.02]);
    }
    drawCurve3D(g, cam, testSlice, P.gold, {st: 3.2, a: shiftT * 0.92, dashed: true, glow: 10});

    // Vertical penalty shoots UP in Sharp Minimum, barely moves in Flat Minimum!
    const sharpTestZ = s37Profile1D(S37_SHARP_X - delta);
    const flatTestZ = s37Profile1D(S37_FLAT_X - delta);
    const pSharpTest = cam.project([S37_SHARP_X, 0, sharpTestZ + 0.02]);
    const pFlatTest = cam.project([S37_FLAT_X, 0, flatTestZ + 0.02]);

    if (pSharp0.visible && pSharpTest.visible) {
      g.line([pSharp0.x, pSharp0.y, pSharpTest.x, pSharpTest.y], P.coral, 3.6, shiftT * 0.95, true, false, false, 12);
      drawGlowDot(g, pSharpTest.x, pSharpTest.y, 8.2, P.coral, {a: shiftT, glow: 18});
      safeText(g, 'Test Shift Cliff', pSharpTest.x - 42, pSharpTest.y + 42, 22, 'anchor', {
        color: P.coral,
        a: shiftT * 0.94,
        align: 'right',
        weight: 700,
      });
    }
    if (pFlat0.visible && pFlatTest.visible) {
      drawGlowDot(g, pFlatTest.x, pFlatTest.y, 7.6, P.green, {a: shiftT, glow: 14});
      safeText(g, 'Robust to Shift', pFlat0.x + 48, pFlat0.y + 78, 23, 'anchor', {
        color: P.green,
        a: shiftT * 0.96,
        align: 'center',
        weight: 700,
      });
    }
  }

  // 4) SGD Noise Trajectory escaping the Sharp canyon and settling smoothly inside the Flat basin!
  if (tFlat > 0.005) {
    const idxF = tFlat * (S37_SGD_PATH.length - 1);
    const maxI = Math.min(S37_SGD_PATH.length - 1, Math.floor(idxF));
    const frac = idxF - maxI;
    const partial: Vec3[] = S37_SGD_PATH.slice(0, maxI + 1);
    if (maxI < S37_SGD_PATH.length - 1) {
      const a3 = S37_SGD_PATH[maxI];
      const b3 = S37_SGD_PATH[maxI + 1];
      partial.push([mix(a3[0], b3[0], frac), mix(a3[1], b3[1], frac), mix(a3[2], b3[2], frac)]);
    }
    drawCurve3D(g, cam, partial, P.gold, {st: 4.2, a: tFlat * 0.96, glow: 16, main: true});
    const tip = partial[partial.length - 1];
    const prTip = cam.project(tip);
    if (prTip.visible) {
      drawGlowDot(g, prTip.x, prTip.y, 9.5, P.gold, {a: tFlat, glow: 20, main: true});
      drawRing(g, prTip.x, prTip.y, 17, P.green, {st: 2.2, a: ease((tFlat - 0.72) / 0.28) * 0.9});
    }
    safeText(g, 'SGD Noise', 915, 228, 25, 'anchor', {
      color: P.gold,
      a: tFlat * 0.96,
      weight: 700,
    });
  }

  // 5) Minimalist 4 SGD Implicit-Bias Levers along upper-left edge (no boxes, pure glowing bars + 2-word labels)
  if (tKnobs > 0.005) {
    const knobs: readonly [string, number, string][] = [
      ['Large LR', 0.0, P.gold],
      ['Small Init', 0.22, P.cyan],
      ['Small Batch', 0.44, P.green],
      ['Momentum', 0.66, P.purple],
    ];
    knobs.forEach(([lbl, delay, col], i) => {
      const ka = ease((tKnobs - delay) / 0.34);
      if (ka <= 0.005) return;
      const ky = 200 + i * 44;
      g.line([92, ky, 92 + 28 * ka, ky], col, 5.0, ka * 0.95, false, false, false, 10);
      safeText(g, lbl, 134, ky + 1, 22, 'anchor', {
        color: col,
        a: ka * 0.95,
        align: 'left',
        weight: 700,
      });
    });
  }

  // Smooth Lipschitz indicator near flat minimum when tLip arrives
  if (tLip > 0.005) {
    safeText(g, 'Low Curvature · Smooth', 1785, 816, 24, 'anchor', {
      color: P.green,
      a: tLip * 0.94,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s38 · s38_adaptive_overfitting_and_fda_trials (2699f)
// Dual clean geometric comparison:
//   Left:  Clinical Trial Pre-Registration seal blocking p-hacking branches
//   Right: ImageNet 10 yr — dozens of glowing cyan paper arcs repeatedly probing
//          one golden public test set core, triggering Adaptive Overfitting fear.
// ===========================================================================
function adaptiveOverfittingAndFdaTrials(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSurp = on(b, 'secondSurprise', 46);
  const tIoa = on(b, 'ioannidis', 54);
  const tPhack = on(b, 'phacking', 54);
  const tImg = on(b, 'imagenet', 54);
  const tHam = on(b, 'hammered', 68);
  const tBan = on(b, 'banned', 48);
  const tOver = on(b, 'overfit', 50);

  const stageA = Math.max(intro * 0.85, tSurp);

  // Subtle vertical stage divider at x = 905
  g.line([905, 130, 905, 810], P.axis, 1.8, stageA * 0.45, false, false, true);

  // ==================== LEFT STAGE: FDA Pre-Registration ====================
  safeText(g, 'Pre-Registration', 485, 118, 30, 'anchor', {
    color: P.gold,
    a: Math.max(stageA * 0.65, tIoa) * 0.98,
    weight: 700,
  });

  // Clean horizontal clinical timeline (x = 110 -> 830, y = 465)
  const yTime = 465;
  const xProto = 150;
  const xSeal = 420;
  const xTrial = 625;
  const xRes = 815;

  const leftA = Math.max(stageA * 0.75, tIoa);
  g.line([xProto, yTime, mix(xProto, xRes, leftA), yTime], P.gloss, 3.0, leftA * 0.85, true, true);

  // Nodes along timeline
  drawGlowDot(g, xProto, yTime, 8.5, P.cyan, {a: leftA, glow: 12, main: true});
  safeText(g, 'Protocol', xProto, yTime + 46, 22, 'anchor', {color: P.cyan, a: leftA * 0.92, weight: 700});

  drawGlowDot(g, xTrial, yTime, 8.5, P.lightCyan, {a: leftA, glow: 10});
  safeText(g, 'Trial', xTrial + 26, yTime + 48, 22, 'anchor', {color: P.lightCyan, a: leftA * 0.9, weight: 700});

  drawGlowDot(g, xRes, yTime, 9.5, P.green, {a: Math.max(leftA * 0.5, tPhack), glow: 16, main: true});
  safeText(g, 'Approved', xRes, yTime + 46, 22, 'anchor', {
    color: P.green,
    a: Math.max(leftA * 0.5, tPhack) * 0.95,
    weight: 700,
  });

  // Locked Gold Pre-Registration Seal (hexagonal shield + vertical barrier at xSeal)
  if (tIoa > 0.005) {
    const sealR = 44;
    const hexPts: Point[] = [];
    for (let i = 0; i <= 6; i++) {
      const th = (i / 6) * Math.PI * 2 - Math.PI / 6;
      hexPts.push([xSeal + Math.cos(th) * sealR, yTime + Math.sin(th) * sealR]);
    }
    g.poly(hexPts, {fill: P.gold, line: P.gold, st: 2.8, a: tIoa, fillAlpha: 0.22, glow: 14, main: true});
    // Vertical dashed lock barrier intercepting retroactive hypothesis branching
    g.line([xSeal, 225, xSeal, 705], P.gold, 2.2, tIoa * 0.55, false, false, true, 8);
    safeText(g, 'FDA Lock', xSeal, 194, 23, 'anchor', {
      color: P.gold,
      a: tIoa * 0.96,
      weight: 700,
    });
  }

  // Blocked coral p-hacking branches rebounding off the locked seal
  if (tPhack > 0.005) {
    const branches: readonly number[] = [-175, -108, 108, 175];
    for (const dy of branches) {
      const pEndY = yTime + dy;
      // Branch approaches from right (after seeing data) and gets stopped cleanly at xSeal + 30!
      g.bezier(
        [xTrial - 8, yTime + (dy > 0 ? 12 : -12)],
        [xTrial - 60, pEndY],
        [xSeal + 90, pEndY],
        [xSeal + 24, pEndY],
        P.coral,
        {st: 2.6, a: tPhack * 0.8, t: tPhack, dashed: true, glow: 8},
      );
      // Small crisp stop bar at the barrier
      g.line([xSeal + 18, pEndY - 12, xSeal + 18, pEndY + 12], P.coral, 3.0, tPhack * 0.9, false, false, false, 8);
    }
    safeText(g, 'p-hacking blocked', 610, 248, 23, 'anchor', {
      color: P.coral,
      a: tPhack * 0.94,
      weight: 700,
    });
    // Clean verified green forward ray passing through the seal
    g.line([xSeal + 46, yTime, xRes - 14, yTime], P.green, 4.4, tPhack * 0.96, true, true, false, 14);
  }

  // ==================== RIGHT STAGE: ImageNet 10 yr Ecosystem ====================
  const rightA = Math.max(stageA * 0.35, tImg);
  safeText(g, 'ImageNet 10 yr', 1395, 118, 30, 'anchor', {
    color: P.cyan,
    a: rightA * 0.98,
    weight: 700,
  });

  // Golden Public Test Set Core at (1675, 465)
  const coreX = 1675;
  const coreY = 465;
  if (rightA > 0.005) {
    drawRing(g, coreX, coreY, 76, P.gold, {st: 2.2, a: rightA * 0.48, glow: 10});
    drawRing(g, coreX, coreY, 48, P.gold, {st: 3.2, a: rightA * 0.88, glow: 16, main: true});
    drawGlowDot(g, coreX, coreY, 18, P.gold, {a: rightA, glow: 22, main: true});
    safeText(g, 'Public Test Set', coreX, coreY + 108, 24, 'anchor', {
      color: P.gold,
      a: rightA * 0.96,
      weight: 700,
    });

    // Decade generation nodes on the left side of Right Stage (2012 -> 2015 -> 2018 -> 2021)
    const gens: readonly [number, number, string][] = [
      [1015, 225, '2012'],
      [1015, 385, '2015'],
      [1015, 545, '2018'],
      [1015, 705, '2021'],
    ];
    // Vertical progression spine linking generations
    g.line([1015, 225, 1015, 705], P.cyan, 2.2, rightA * 0.55, true, false);

    gens.forEach(([gx, gy, yr], gi) => {
      const ga = rightA * ease((b.frame - cueFrame(b, 'imagenet') - gi * 22) / 36);
      const nodeA = Math.max(rightA * 0.4, ga);
      drawGlowDot(g, gx, gy, 8.5, P.cyan, {a: nodeA, glow: 12, main: true});
      safeText(g, yr, gx - 24, gy, 22, 'number', {
        color: P.gloss,
        a: nodeA * 0.92,
        align: 'right',
      });

      // Multiple luminous cyan paper arcs hammering the SAME golden public test core!
      if (tHam > 0.005) {
        const subOffsets = [-32, -10, 12, 34];
        subOffsets.forEach((off, si) => {
          const arcProg = ease((tHam - (gi * 0.14 + si * 0.04)) / 0.42);
          if (arcProg <= 0.005) return;
          const ctrlX = 1345 + si * 22;
          const ctrlY = gy + off * 2.2 + (coreY - gy) * 0.25;
          g.bezier(
            [gx + 14, gy + off * 0.35],
            [ctrlX, ctrlY],
            [coreX - 180, coreY + off * 0.7],
            [coreX - 54, coreY + off * 0.32],
            si === 1 ? P.lightCyan : P.cyan,
            {st: 2.0, a: arcProg * 0.68, t: arcProg, arrow: si === 1, glow: 6, main: si === 1},
          );
        });

        // Subtle gold feedback arc returning leaderboard signal to the next generation!
        if (gi < gens.length - 1) {
          const fbProg = ease((tHam - (0.25 + gi * 0.16)) / 0.36);
          if (fbProg > 0.005) {
            const nextY = gens[gi + 1][1];
            g.bezier(
              [coreX - 50, coreY + 26 + gi * 8],
              [1360, nextY + 26],
              [1180, nextY + 12],
              [gx + 16, nextY - 6],
              P.gold,
              {st: 1.8, a: fbProg * 0.46, t: fbProg, dashed: true, arrow: true},
            );
          }
        }
      }
    });
  }

  // Coral adaptive-overfitting warning halo around the golden test core
  const fearA = Math.max(tBan * 0.65, tOver);
  if (fearA > 0.005) {
    drawRing(g, coreX, coreY, 96, P.coral, {st: 3.0, a: fearA * 0.88, glow: 18});
    drawRing(g, coreX, coreY, 118, P.coral, {st: 1.8, a: fearA * 0.48, glow: 10});
    safeText(g, 'Adaptive Overfitting', 1395, 788, 28, 'anchor', {
      color: P.coral,
      a: fearA * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s39 · s39_imagenet_v2_linear_ranking (2805f)
// Clean high-contrast scatter plot faithful to Recht, Roelofs, Schmidt & Shankar (2019):
//   - Dashed white diagonal y = x
//   - 32 classic & modern vision models light up along a crisp straight line
//   - Uniform -11 pts vertical drop arrow + glowing green linear fit (Rank Preserved!)
// ===========================================================================
function imagenetV2LinearRanking(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tRecht = on(b, 'recht', 46);
  const tRep = on(b, 'replicate', 52);
  const tV2 = on(b, 'v2', 48);
  const tPlot = on(b, 'plot', 54);
  const tFocus = on(b, 'focus', 56);
  const tDrop = on(b, 'drop11', 56);
  const tLine = on(b, 'straightLine', 62);
  const tNoDer = on(b, 'noDerail', 48);

  // Opening clean replication pipeline visual (Phase 1) that crossfades cleanly out when scatter opens!
  const [pipeA, plotA] = phaseSwap(tPlot);
  const preA = Math.max(intro * 0.85, tRecht) * pipeA;

  if (preA > 0.005) {
    // Minimalist horizontal pipeline: Original ImageNet (2009) ===(Replicate Pipeline)===> ImageNet-V2 (2019)
    const yMid = 445;
    const xL = 330;
    const xM = 960;
    const xR = 1590;

    drawRing(g, xL, yMid, 72, P.cyan, {st: 3.2, a: preA * 0.9, glow: 14, main: true});
    drawGlowDot(g, xL, yMid, 16, P.cyan, {a: preA, glow: 18});
    safeText(g, 'ImageNet', xL, yMid - 110, 30, 'anchor', {color: P.cyan, a: preA * 0.96, weight: 700});
    safeText(g, '2009', xL, yMid + 106, 24, 'number', {color: P.gloss, a: preA * 0.86});

    if (tRep > 0.005) {
      g.line([xL + 84, yMid, mix(xL + 84, xM - 84, tRep), yMid], P.gold, 3.2, preA * tRep * 0.92, true, true, false, 10);
      drawRing(g, xM, yMid, 62, P.gold, {st: 2.6, a: preA * tRep * 0.88, glow: 12, main: true});
      safeText(g, 'Scrape & Clean', xM, yMid - 102, 26, 'anchor', {color: P.gold, a: preA * tRep * 0.94, weight: 700});
      safeText(g, 'From Scratch', xM, yMid + 100, 22, 'anchor', {color: P.gloss, a: preA * tRep * 0.86});
    }

    if (tV2 > 0.005) {
      g.line([xM + 74, yMid, mix(xM + 74, xR - 84, tV2), yMid], P.green, 3.4, preA * tV2 * 0.95, true, true, false, 12);
      drawRing(g, xR, yMid, 72, P.green, {st: 3.4, a: preA * tV2 * 0.94, glow: 16, main: true});
      drawGlowDot(g, xR, yMid, 16, P.green, {a: preA * tV2, glow: 20});
      safeText(g, 'ImageNet-V2', xR, yMid - 110, 30, 'anchor', {color: P.green, a: preA * tV2 * 0.98, weight: 700});
      safeText(g, '2019 · Fresh Test', xR, yMid + 106, 24, 'anchor', {color: P.green, a: preA * tV2 * 0.9});
    }
  }

  // ==================== PHASE 2: Hero Square Scatter Plot ====================
  if (plotA > 0.005) {
    const ax = createAxes2D({
      x0: 365,
      x1: 1555,
      y0: 785,
      y1: 135,
      xRange: [50, 88],
      yRange: [38, 86],
    });

    drawAxes2D(g, ax, {
      a: plotA,
      xTicks: [55, 60, 65, 70, 75, 80, 85],
      yTicks: [40, 50, 60, 70, 80],
      xFmt: (v) => `${v}%`,
      yFmt: (v) => `${v}%`,
      gridAlpha: 0.11,
      main: true,
    });

    safeText(g, 'ImageNet Accuracy', (ax.x0 + ax.x1) * 0.5, ax.y0 + 58, 26, 'anchor', {
      color: P.cyan,
      a: plotA * 0.96,
      weight: 700,
    });
    safeText(g, 'ImageNet-V2', ax.x0 - 20, ax.y1 - 28, 26, 'anchor', {
      color: P.green,
      a: plotA * 0.96,
      align: 'right',
      weight: 700,
    });
    safeText(g, 'Recht et al. 2019', ax.x1, 102, 19, 'source', {
      color: P.gloss,
      a: plotA * 0.8,
      align: 'right',
    });

    // Dashed white identity diagonal y = x
    const diagT = plotA;
    const xD0 = 52;
    const xD1 = mix(52, 85, diagT);
    g.line([ax.px(xD0), ax.py(xD0), ax.px(xD1), ax.py(xD1)], P.white, 2.4, plotA * 0.72, false, true, true, 6);
    g.tex(`\\textcolor{${P.white}}{y = x}`, ax.px(83.2), ax.py(84.2) - 18, 28, 'formula', {
      a: plotA * 0.88,
      align: 'right',
    });

    // Translucent coral shift band between y = x and the linear fit line once -11 pts appears
    if (tDrop > 0.005) {
      drawCurveBand(
        g,
        ax,
        (x) => x,
        (x) => S39_FIT.slope * x + S39_FIT.intercept,
        {
          steps: 40,
          fill: P.coral,
          fill2: P.bg,
          a: plotA * tDrop,
          fillAlpha: 0.16,
          t: tDrop,
          xMin: 55,
          xMax: 84.5,
        },
      );
    }

    // Crisp bright green linear fit line slicing straight through all 32 vision models!
    if (tLine > 0.005) {
      const fx0 = 54.5;
      const fx1 = mix(54.5, 85.2, tLine);
      g.line(
        [ax.px(fx0), ax.py(S39_FIT.slope * fx0 + S39_FIT.intercept), ax.px(fx1), ax.py(S39_FIT.slope * fx1 + S39_FIT.intercept)],
        P.green,
        4.6,
        plotA * tLine * 0.96,
        false,
        true,
        false,
        16,
      );
      safeText(g, 'Rank Preserved', ax.px(81.5), ax.py(54.0), 29, 'anchor', {
        color: P.green,
        a: plotA * tLine * 0.98,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{R^{2} \\approx 0.99}`, ax.px(81.5), ax.py(48.8), 28, 'formula', {
        a: plotA * Math.max(tLine * 0.7, tNoDer) * 0.95,
      });
    }

    // 32 classic-to-modern vision models lighting up progressively from lower-left to upper-right
    const fFocus = cueFrame(b, 'focus');
    S39_MODELS.forEach((m, i) => {
      const da = plotA * Math.max(tFocus * 0.2, ease((b.frame - (fFocus + i * 11)) / 26));
      if (da <= 0.005) return;
      const sx = ax.px(m.orig);
      const sy = ax.py(m.v2);
      const col = m.name ? P.gold : P.cyan;
      drawGlowDot(g, sx, sy, m.name ? 7.6 : 5.6, col, {a: da, glow: m.name ? 14 : 9, main: Boolean(m.name)});
      if (m.name) {
        const aboveLeft = m.name === 'PNASNet' || m.name === 'ResNet-50';
        const dx = aboveLeft ? -18 : 16;
        const dy = aboveLeft ? -26 : m.name === 'VGG-16' ? 26 : 20;
        safeText(g, m.name, sx + dx, sy + dy, 20, 'anchor', {
          color: P.gold,
          a: da * 0.92,
          align: aboveLeft ? 'right' : 'left',
        });
      }
    });

    // Crisp coral vertical drop arrow showing uniform -11 pts distribution shift!
    if (tDrop > 0.005) {
      const xRef = 69.0;
      const yTop = ax.py(xRef);
      const yBot = ax.py(S39_FIT.slope * xRef + S39_FIT.intercept);
      const sxRef = ax.px(xRef);
      const yCur = mix(yTop, yBot, tDrop);
      g.line([sxRef, yTop + 4, sxRef, yCur - 4], P.coral, 3.8, plotA * tDrop * 0.96, true, true, false, 12);
      safeText(g, '-11 pts', sxRef - 20, (yTop + yBot) * 0.5, 30, 'anchor', {
        color: P.coral,
        a: plotA * tDrop * 0.98,
        align: 'right',
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s40 · s40_open_frontier_generalization (2785f)
// Twin-beam geometric synthesis converging into a calm dashed Open Frontier starfield:
//   Upper beam: Distribution Shift (-11 pts robustness warning)
//   Lower beam: Overparameterized Resilience (double descent & rank stability)
//   Right field: Open Frontier + Empirical Validation / Model Selection compass
// ===========================================================================
function openFrontierGeneralization(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTwin = on(b, 'twin', 48);
  const tFirst = on(b, 'first', 52);
  const tFrag = on(b, 'fragile', 48);
  const tSecond = on(b, 'second', 52);
  const tRes = on(b, 'resilient', 48);
  const tNotCl = on(b, 'notClosed', 56);
  const tFront = on(b, 'frontier', 62);
  const tVal = on(b, 'validation', 52);

  const nexusX = 1035;
  const nexusY = 445;

  // --- UPPER-LEFT LESSON: Distribution Shift (-11 pts miniature geometric glyph + coral-gold beam) ---
  const topA = Math.max(intro * 0.72, tTwin * 0.6, tFirst);
  if (topA > 0.005) {
    // Minimalist parallel shifted lines inset (x = 135..405, y = 175..320)
    g.line([145, 315, 395, 175], P.white, 2.0, topA * 0.6, false, false, true);
    g.line([145, 360, 395, 220], P.coral, 3.4, topA * 0.95, false, true, false, 12);
    g.line([275, 244, 275, 286], P.coral, 2.8, topA * 0.92, true, false, false, 8);
    safeText(g, '-11 pts', 298, 304, 22, 'anchor', {color: P.coral, a: topA * 0.95, align: 'left', weight: 700});

    safeText(g, 'Distribution Shift', 270, 140, 28, 'anchor', {
      color: P.coral,
      a: topA * 0.98,
      weight: 700,
    });

    // Sweeping upper coral-gold light beam into the central nexus
    const beam1T = Math.max(tFirst * 0.55, tFrag);
    g.bezier([415, 265], [640, 265], [780, 355], [nexusX - 18, nexusY - 12], P.coral, {
      st: 4.8,
      a: beam1T * 0.94,
      t: beam1T,
      glow: 16,
      main: true,
    });
    g.bezier([415, 278], [640, 280], [780, 366], [nexusX - 18, nexusY - 6], P.gold, {
      st: 2.2,
      a: beam1T * 0.6,
      t: beam1T,
      glow: 8,
    });
    safeText(g, 'OOD Fragility', 670, 256, 23, 'anchor', {
      color: P.orange,
      a: tFrag * 0.92,
      weight: 700,
    });
  }

  // --- LOWER-LEFT LESSON: Overparameterized Resilience (miniature double descent glyph + cyan-green beam) ---
  const botA = Math.max(intro * 0.35, tSecond);
  if (botA > 0.005) {
    // Minimalist double-descent silhouette (x = 145..395, y = 550..710)
    const ddPts: Point[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const d = mix(0.3, 11.5, u);
      ddPts.push([mix(145, 395, u), mix(710, 545, s33TestError(d))]);
    }
    g.path(ddPts, P.cyan, 3.6, botA * 0.96, true, false, 12);
    drawGlowDot(g, mix(145, 395, 0.42), mix(710, 545, S33_PEAK_Y), 5.5, P.coral, {a: botA, glow: 10});
    drawGlowDot(g, 395, mix(710, 545, s33TestError(11.5)), 6.5, P.green, {a: botA, glow: 14});

    safeText(g, 'Overparameterized Resilience', 270, 750, 26, 'anchor', {
      color: P.cyan,
      a: botA * 0.98,
      weight: 700,
    });

    // Sweeping lower cyan-green light beam into the central nexus
    const beam2T = Math.max(tSecond * 0.55, tRes);
    g.bezier([415, 625], [640, 625], [780, 535], [nexusX - 18, nexusY + 12], P.cyan, {
      st: 4.8,
      a: beam2T * 0.94,
      t: beam2T,
      glow: 16,
      main: true,
    });
    g.bezier([415, 612], [640, 610], [780, 524], [nexusX - 18, nexusY + 6], P.green, {
      st: 2.2,
      a: beam2T * 0.65,
      t: beam2T,
      glow: 8,
    });
    safeText(g, 'Double Descent & Rank', 670, 636, 23, 'anchor', {
      color: P.green,
      a: tRes * 0.92,
      weight: 700,
    });
  }

  // --- CENTRAL CONVERGENCE NEXUS & OPEN FRONTIER STARFIELD (RIGHT HALF) ---
  const nexA = Math.max(tRes * 0.55, tNotCl);
  if (nexA > 0.005) {
    drawRing(g, nexusX, nexusY, 34, P.gold, {st: 2.6, a: nexA * 0.85, glow: 16, main: true});
    drawGlowDot(g, nexusX, nexusY, 12, P.white, {a: nexA, glow: 22, main: true});
  }

  const frontA = Math.max(tNotCl * 0.45, tFront);
  if (frontA > 0.005) {
    // Expanding dashed frontier trajectories fanning into an open starry horizon (x = 1015..1805)
    const rays: readonly [number, string, number][] = [
      [195, P.purple, 0.0],
      [280, P.cyan, 0.10],
      [365, P.lightCyan, 0.18],
      [445, P.gold, 0.05],
      [525, P.green, 0.14],
      [610, P.cyan, 0.22],
      [695, P.purple, 0.28],
    ];
    rays.forEach(([endY, col, delay]) => {
      const rt = ease((frontA - delay) / 0.72);
      if (rt <= 0.005) return;
      g.bezier(
        [nexusX + 20, nexusY],
        [1240, mix(nexusY, endY, 0.35)],
        [1520, mix(nexusY, endY, 0.82)],
        [1795, endY],
        col,
        {st: endY === 445 ? 3.4 : 2.2, a: rt * (endY === 445 ? 0.92 : 0.68), t: rt, dashed: true, arrow: true, glow: 10, main: endY === 445},
      );
    });

    // Calm deterministic astronomical nodes in the open frontier sky
    const stars: readonly [number, number, number, string][] = [
      [1215, 260, 4.5, P.lightCyan],
      [1365, 190, 5.2, P.purple],
      [1495, 295, 4.8, P.gold],
      [1640, 215, 6.0, P.cyan],
      [1745, 345, 5.0, P.white],
      [1285, 575, 4.8, P.green],
      [1440, 645, 5.5, P.cyan],
      [1610, 545, 5.2, P.gold],
      [1725, 660, 6.0, P.purple],
      [1545, 415, 5.8, P.white],
    ];
    stars.forEach(([sx, sy, r, col], i) => {
      const sa = ease((frontA - i * 0.05) / 0.45);
      if (sa > 0.005) {
        drawGlowDot(g, sx, sy, r, col, {a: sa * 0.9, glow: 12});
      }
    });

    safeText(g, 'Open Frontier', 1435, 134, 32, 'anchor', {
      color: P.gold,
      a: tFront * 0.98,
      weight: 700,
    });
  }

  // Closing bridge rule into Act 5: Empirical Validation & Model Selection
  if (tVal > 0.005) {
    const yRule = 815;
    g.line([1120, yRule, mix(1120, 1785, tVal), yRule], P.gold, 2.2, tVal * 0.72, true, false, false, 8);
    safeText(g, 'Empirical Validation', 1275, yRule - 26, 23, 'anchor', {
      color: P.lightCyan,
      a: tVal * 0.94,
      weight: 700,
    });
    safeText(g, 'Model Selection', 1625, yRule - 26, 23, 'anchor', {
      color: P.green,
      a: tVal * 0.94,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  s31_classical_warning_broken: classicalWarningBroken,
  s32_interpolation_paradox_question: interpolationParadoxQuestion,
  s33_model_wise_double_descent: modelWiseDoubleDescent,
  s34_sample_wise_double_descent: sampleWiseDoubleDescent,
  s35_norm_vs_parameter_count: normVsParameterCount,
  s36_implicit_regularization_optimizers: implicitRegularizationOptimizers,
  s37_flat_minima_and_sgd_knobs: flatMinimaAndSgdKnobs,
  s38_adaptive_overfitting_and_fda_trials: adaptiveOverfittingAndFdaTrials,
  s39_imagenet_v2_linear_ranking: imagenetV2LinearRanking,
  s40_open_frontier_generalization: openFrontierGeneralization,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
