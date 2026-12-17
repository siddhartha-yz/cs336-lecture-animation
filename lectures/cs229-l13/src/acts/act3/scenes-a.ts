// Act 3 Part A: s21_forward_sde_wiener .. s25_anderson_theorem_score_reveal
// True 3B1B v4 Gold Standard · 100% pure English canvas · Zero CJK · Zero camera jitter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  offAt,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  FORWARD_PATHS,
  MICRO_WIENER,
  N_SDE_STEPS,
  S24_NOISE_SEEDS,
  SCORE_TRAJS_2D,
  density2D,
  drawCirclePath,
  drawDensityArea,
  drawPartialPath,
  drawVectorArrow,
  drawVerticalDensity,
  marginalPdf1D,
  normPdf,
  score2D,
  smoothPulse,
} from './math';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s21 · Forward SDE & Wiener Process (2926f · stableFrames: [1366, 2487])
// ===========================================================================
const s21_forward_sde_wiener: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Main continuous-time SDE stage: t in [0, 1], x in [-3.2, 3.2]
  const ax = createAxes2D({
    x0: 210,
    y0: 785,
    x1: 1650,
    y1: 275,
    xRange: [0, 1],
    yRange: [-3.2, 3.2],
  });

  // Subtle horizontal midline x = 0 and axis frame
  const midY = ax.py(0);
  g.line([ax.x0, midY, ax.x1, midY], P.axis, 1.2, intro * 0.35, false, false, true);
  drawAxes2D(g, ax, {
    a: intro,
    gridAlpha: 0.1,
    xTicks: [],
    yTicks: [],
    axisColor: P.gloss,
    main: true,
  });

  // Time axis ticks: 0 and T
  g.line([ax.x0, ax.y0 - 6, ax.x0, ax.y0 + 7], P.gloss, 2, intro, false, false);
  g.line([ax.x1, ax.y0 - 6, ax.x1, ax.y0 + 7], P.gloss, 2, intro, false, false);
  g.tex('0', ax.x0, ax.y0 + 30, 26, 'number', {color: P.gloss, a: intro});
  g.tex('T', ax.x1, ax.y0 + 30, 26, 'number', {color: P.gloss, a: intro});
  g.tex('t', ax.x1 + 40, ax.y0, 28, 'formula', {color: P.white, a: intro});
  g.tex('X_t', ax.x0 - 44, ax.y1 - 8, 28, 'formula', {color: P.cyan, a: intro});

  // Left & right marginal density silhouettes (p_0 at t=0, p_T at t=T)
  const p0Alpha = intro * 0.9;
  drawVerticalDensity(
    g,
    ax.x0 - 4,
    ax.y1 + 14,
    ax.y0 - 14,
    v => marginalPdf1D(v, 0),
    [-3.1, 3.1],
    130,
    -1,
    P.cyan,
    {fillAlpha: 0.25, st: 2.5, a: p0Alpha, glow: 7},
  );
  g.tex('p_0', ax.x0 - 82, ax.y1 + 32, 26, 'formula', {color: P.cyan, a: p0Alpha});

  const pTAlpha = onAt(b, 860, 50);
  drawVerticalDensity(
    g,
    ax.x1 + 4,
    ax.y1 + 14,
    ax.y0 - 14,
    v => marginalPdf1D(v, 1),
    [-3.1, 3.1],
    190,
    1,
    P.gold,
    {fillAlpha: 0.22, st: 2.5, a: pTAlpha, glow: 6},
  );
  g.tex('p_T', ax.x1 + 88, ax.y1 + 32, 26, 'formula', {color: P.gold, a: pTAlpha});

  // Phase 1 (0..640): Discrete Markov chain x_0 -> x_1 -> ... -> x_T
  // Smoothly crossfades into continuous-time trajectories starting around f=490..660
  const discreteA = onAt(b, 160, 40) * offAt(b, 530, 75);
  if (discreteA > 0.005) {
    const nDisc = 10;
    const pRef = FORWARD_PATHS[2];
    const discPts: Point[] = [];
    for (let k = 0; k <= nDisc; k++) {
      const idx = Math.round((k / nDisc) * N_SDE_STEPS);
      const sx = ax.px(k / nDisc);
      const sy = ax.py(pRef.xs[idx]);
      discPts.push([sx, sy]);
    }
    const discProg = onAt(b, 230, 210);
    for (let k = 0; k <= nDisc; k++) {
      const kt = ease((discProg * (nDisc + 1) - k) / 1.4);
      if (kt <= 0) continue;
      const [sx, sy] = discPts[k];
      g.line([sx, ax.y0, sx, ax.y1 + 35], P.axis, 1.1, discreteA * kt * 0.35, false, false, true);
      if (k > 0) {
        const [px, py] = discPts[k - 1];
        g.line([px, py, mix(px, sx, kt), mix(py, sy, kt)], P.lightCyan, 2.5, discreteA * kt * 0.8, false, false, true);
      }
      drawGlowDot(g, sx, sy, 6.5, P.cyan, {a: discreteA * kt, glow: 8});
    }
    g.tex('x_0', discPts[0][0], discPts[0][1] - 28, 25, 'formula', {color: P.lightCyan, a: discreteA * onAt(b, 330, 30)});
    g.tex('x_T', discPts[nDisc][0], discPts[nDisc][1] - 28, 25, 'formula', {color: P.lightCyan, a: discreteA * onAt(b, 420, 30)});
  }

  // Phase 2 (500..2926): 24 continuous-time Brownian paths fanning smoothly from p_0 to p_T
  const contGrow = onAt(b, 510, 430); // sweeps from t=0 to t=T across f=510..940
  const driftHi = smoothPulse(f, 1480, 1715, 28);
  const diffHi = smoothPulse(f, 1720, 1940, 28);
  const zoomOn = onAt(b, 2220, 48);

  const heroIdx = 5;
  for (let i = 0; i < FORWARD_PATHS.length; i++) {
    const pathData = FORWARD_PATHS[i];
    const isHero = i === heroIdx;
    const pts: Point[] = [];
    for (let k = 0; k <= N_SDE_STEPS; k++) {
      pts.push([ax.px(k / N_SDE_STEPS), ax.py(pathData.xs[k])]);
    }
    const baseA = isHero ? 0.96 : mix(0.32, 0.16, zoomOn);
    const pathCol = isHero
      ? P.cyan
      : pathData.mode === 0
        ? P.cyan
        : P.blue;
    const endPt = drawPartialPath(g, pts, contGrow, pathCol, {
      st: isHero ? 3.2 : 1.55,
      a: baseA * onAt(b, 495 + (i % 6) * 14, 38),
      glow: isHero ? 10 : 0,
      main: isHero,
    });
    if (isHero && endPt && contGrow > 0.02 && contGrow < 0.995) {
      drawGlowDot(g, endPt[0], endPt[1], 6, P.white, {a: 0.95, glow: 12});
    }
  }

  // Drift & diffusion local highlight cues on hero path
  if (driftHi > 0.01) {
    const k0 = 42;
    const xA = ax.px(k0 / N_SDE_STEPS);
    const yA = ax.py(FORWARD_PATHS[heroIdx].xs[k0]);
    const xB = ax.px((k0 + 18) / N_SDE_STEPS);
    const yB = ax.py(FORWARD_PATHS[heroIdx].xs[k0] * 0.78);
    drawVectorArrow(g, xA, yA, xB, yB, P.cyan, {st: 3.4, a: driftHi, head: 11, glow: 12});
  }
  if (diffHi > 0.01) {
    const k0 = 76;
    const xA = ax.px(k0 / N_SDE_STEPS);
    const yA = ax.py(FORWARD_PATHS[heroIdx].xs[k0]);
    drawRing(g, xA, yA, 34 * diffHi, P.gold, {st: 2.6, a: diffHi * 0.9, glow: 10});
  }

  // Hero Equation Eq. 14.30 at top center (writes cleanly f=1240..1310, complete well before stableFrame=1366!)
  const eqWrite = onAt(b, 1240, 68);
  const eqA = onAt(b, 1235, 22);
  g.tex(`dX_t = \\textcolor{${P.cyan}}{f(X_t, t)\\,dt} + \\textcolor{${P.gold}}{g(t)\\,dW_t}`, 960, 132, 46, 'formula', {
    color: P.white,
    a: eqA,
    write: eqWrite,
    glow: 4,
  });
  // Subtle underline pulses synced to drift and diffusion narration
  if (driftHi > 0.01) {
    g.line([745, 168, 975, 168], P.cyan, 3, driftHi, false, false, false, 10);
  }
  if (diffHi > 0.01) {
    g.line([1030, 168, 1238, 168], P.gold, 3, diffHi, false, false, false, 10);
  }

  // Sparse English labels above stage corners
  g.text('Forward SDE', 225, 132, 26, 'anchor', {color: P.gloss, a: onAt(b, 1140, 36), align: 'left'});
  g.text('Wiener Process', 1650, 132, 26, 'anchor', {color: P.gold, a: onAt(b, 2030, 36), align: 'right'});

  // Phase 3 (2220..2926): Magnifying glass zooming into infinitesimal increment dW_t ~ N(0, dt)
  if (zoomOn > 0.005) {
    const kZ = 72;
    const zx = ax.px(kZ / N_SDE_STEPS);
    const zy = ax.py(FORWARD_PATHS[heroIdx].xs[kZ]);
    const lensR = 28;
    const bigCx = 1430;
    const bigCy = 445;
    const bigR = 148;

    drawCirclePath(g, zx, zy, lensR, P.gold, {st: 2.6, a: zoomOn, glow: 8});

    // Clean tangent connector lines from small lens to zoomed circle
    g.line([zx + lensR * 0.72, zy - lensR * 0.72, bigCx - bigR * 0.85, bigCy - bigR * 0.52], P.gold, 1.5, zoomOn * 0.65, false, false, true);
    g.line([zx + lensR * 0.72, zy + lensR * 0.72, bigCx - bigR * 0.85, bigCy + bigR * 0.52], P.gold, 1.5, zoomOn * 0.65, false, false, true);

    // Solid dark velvet backing circle + golden rim
    drawCirclePath(g, bigCx, bigCy, bigR, P.gold, {
      st: 3.0,
      a: zoomOn,
      fill: P.bg,
      fillAlpha: 0.94,
      glow: 10,
      main: true,
    });

    // Inside zoomed lens: crisp micro-Brownian path segment
    const mPts: Point[] = [];
    const mStart = bigCx - 108;
    const mEnd = bigCx + 28;
    const nM = MICRO_WIENER.length - 1;
    for (let i = 0; i <= nM; i++) {
      const px = mix(mStart, mEnd, i / nM);
      const py = bigCy + MICRO_WIENER[i] * 38;
      if (Math.hypot(px - bigCx, py - bigCy) < bigR - 14) {
        mPts.push([px, py]);
      }
    }
    const mGrow = onAt(b, 2245, 70);
    drawPartialPath(g, mPts, mGrow, P.gold, {st: 2.5, a: zoomOn, glow: 7});

    // Vertical mini Gaussian bell on right side of zoomed lens representing dW_t ~ N(0, dt)
    const bellA = onAt(b, 2520, 42);
    const bellX = bigCx + 42;
    g.line([bellX, bigCy - 86, bellX, bigCy + 86], P.axis, 1.4, zoomOn * bellA * 0.8, false, false);
    drawVerticalDensity(
      g,
      bellX,
      bigCy - 84,
      bigCy + 84,
      v => normPdf(v, 0, 0.85),
      [-2.5, 2.5],
      145,
      1,
      P.lightCyan,
      {fillAlpha: 0.3, st: 2.4, a: zoomOn * bellA, glow: 6, steps: 40},
    );

    // Clean dW_t ~ N(0, dt) formula directly under the magnifier (writes f=2360..2415, done before stableFrame=2487!)
    const dwWrite = onAt(b, 2360, 55);
    g.tex(
      `dW_t \\sim \\mathcal{N}(0,\\, dt)`,
      bigCx,
      bigCy + bigR + 40,
      30,
      'formula',
      {color: P.gold, a: onAt(b, 2355, 20), write: dwWrite},
    );
  }
};

// ===========================================================================
// s22 · Drift & Diffusion Dictionary (2826f · stableFrames: [1306, 2402])
// ===========================================================================
const s22_drift_and_diffusion_dictionary: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Two symmetric open column rails (NO glass boxes, pure 3B1B precision diagram)
  const leftX = 480;
  const rightX = 1440;
  const row1Y = 235;
  const row2Y = 395;

  // Column labels + understated vertical axis hairlines
  g.text('Discrete Chain', leftX, 118, 28, 'anchor', {color: P.gloss, a: intro * onAt(b, 240, 35)});
  g.text('Continuous SDE', rightX, 118, 28, 'anchor', {color: P.white, a: intro * onAt(b, 60, 35)});
  g.line([leftX - 240, 148, leftX + 240, 148], P.axis, 1.4, intro * 0.65, false, true);
  g.line([rightX - 240, 148, rightX + 240, 148], P.axis, 1.4, intro * 0.65, false, true);

  // Row 1: Deterministic Drift Mapping
  // Right appears first (f=510..565), Left appears at discrete shrinkage (f=1070..1130) — both done well before stableFrame=1306!
  const r1RightA = onAt(b, 500, 26);
  const r1RightW = onAt(b, 505, 58);
  const r1LeftA = onAt(b, 1065, 26);
  const r1LeftW = onAt(b, 1070, 58);
  const r1Bridge = onAt(b, 950, 140);
  const r1Focus = smoothPulse(f, 500, 1390, 30);

  g.tex(`\\textcolor{${P.cyan}}{f(X_t, t)\\,dt}`, rightX, row1Y, 42, 'formula', {
    color: P.cyan,
    a: r1RightA,
    write: r1RightW,
    glow: 6 * r1Focus,
  });
  g.tex(`(\\sqrt{\\alpha_t} - 1)\\,x_{t-1}`, leftX, row1Y, 40, 'formula', {
    color: P.lightCyan,
    a: r1LeftA,
    write: r1LeftW,
    glow: 5 * r1Focus,
  });

  // Glowing cyan double-ended Bezier bridge connecting discrete & continuous drift
  if (r1Bridge > 0.01) {
    g.bezier(
      [leftX + 225, row1Y],
      [810, row1Y - 22],
      [1110, row1Y - 22],
      [rightX - 185, row1Y],
      P.cyan,
      {st: 2.8, a: r1Bridge * 0.9, t: r1Bridge, arrow: true, glow: 8, main: true},
    );
    g.text('Deterministic Drift', 960, row1Y - 40, 24, 'anchor', {
      color: P.cyan,
      a: onAt(b, 760, 36),
    });
  }

  // Row 2: Isotropic Noise Variance Mapping
  // Right appears f=1470..1920, Left beta_t appears f=2060..2115 — both done well before stableFrame=2402!
  const r2RightA = onAt(b, 1465, 28);
  const r2RightW = onAt(b, 1470, 62);
  const r2LeftA = onAt(b, 2060, 28);
  const r2LeftW = onAt(b, 2065, 52);
  const r2Bridge = onAt(b, 1980, 120);
  const r2Focus = smoothPulse(f, 1465, 2210, 30);

  // Show g(t) dW_t -> variance g(t)^2 dt cleanly on the right
  const r2VarSwap = onAt(b, 1855, 65);
  const [dwOut, varIn] = [1 - ease(r2VarSwap / 0.44), ease((r2VarSwap - 0.56) / 0.44)];
  if (dwOut > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{g(t)\\,dW_t}`, rightX, row2Y, 42, 'formula', {
      color: P.gold,
      a: r2RightA * dwOut,
      write: r2RightW,
      glow: 6 * r2Focus,
    });
  }
  if (varIn > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{g(t)^2\\,dt}`, rightX, row2Y, 44, 'formula', {
      color: P.gold,
      a: varIn,
      write: 1,
      glow: 6 * r2Focus,
    });
  }

  g.tex(`\\textcolor{${P.gold}}{\\beta_t}`, leftX, row2Y, 46, 'formula', {
    color: P.gold,
    a: r2LeftA,
    write: r2LeftW,
    glow: 6 * r2Focus,
  });

  if (r2Bridge > 0.01) {
    g.bezier(
      [leftX + 80, row2Y],
      [780, row2Y + 22],
      [1140, row2Y + 22],
      [rightX - 155, row2Y],
      P.gold,
      {st: 2.8, a: r2Bridge * 0.9, t: r2Bridge, arrow: true, glow: 8, main: true},
    );
    g.text('Noise Variance', 960, row2Y + 42, 24, 'anchor', {
      color: P.gold,
      a: onAt(b, 1840, 36),
    });
  }

  // Lower Stage (y = 530..815): Synchronized Density Dissolution p_0 -> p_T
  const densBaseY = 795;
  const densLeftX0 = 190;
  const densLeftX1 = 690;
  const densMidX0 = 760;
  const densMidX1 = 1160;
  const densRightX0 = 1230;
  const densRightX1 = 1730;
  const densA = intro * 0.95;

  // Baseline rails (main: true ensures generous width & height at both stableFrames!)
  g.line([densLeftX0, densBaseY, densLeftX1, densBaseY], P.gloss, 2, densA, false, true);
  g.line([densRightX0, densBaseY, densRightX1, densBaseY], P.gloss, 2, densA, false, true);

  // Left: crisp bimodal data density p_0
  const xsL: number[] = [];
  const ysL: number[] = [];
  const xsR: number[] = [];
  const ysR: number[] = [];
  const steps = 80;
  const morphT = ease((f - 2220) / 520); // smoothly dissolves during final sentence
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const xVal = mix(-3.0, 3.0, u);
    xsL.push(mix(densLeftX0, densLeftX1, u));
    ysL.push(densBaseY - marginalPdf1D(xVal, 0) * 320);

    xsR.push(mix(densRightX0, densRightX1, u));
    ysR.push(densBaseY - marginalPdf1D(xVal, mix(0.25, 1.0, morphT)) * 390);
  }
  drawDensityArea(g, xsL, ysL, densBaseY, P.cyan, {fillAlpha: 0.25, st: 3.0, a: densA, glow: 8, main: true});
  drawDensityArea(g, xsR, ysR, densBaseY, P.gold, {fillAlpha: 0.22, st: 3.0, a: densA * mix(0.45, 1, onAt(b, 2220, 45)), glow: 8, main: true});

  g.tex('p_0', (densLeftX0 + densLeftX1) * 0.5, densBaseY + 34, 30, 'formula', {color: P.cyan, a: densA});
  g.tex('p_T', (densRightX0 + densRightX1) * 0.5, densBaseY + 34, 30, 'formula', {color: P.gold, a: densA * mix(0.45, 1, onAt(b, 2220, 45))});

  // Middle morphing density ribbon & animated drift + diffusion arrows
  const midFlowA = onAt(b, 2200, 40);
  g.zoomRibbon([densLeftX1 + 12, densLeftX1 + 12, densBaseY - 75], [densRightX0 - 12, densRightX0 - 12, densBaseY - 75], P.cyan, {
    fill2: P.gold,
    a: densA * 0.35,
    st: 0,
    fillAlpha: 0.2,
  });
  drawVectorArrow(g, densMidX0 + 25, densBaseY - 88, densMidX1 - 25, densBaseY - 88, P.white, {
    st: 2.8,
    a: densA * mix(0.45, 1, midFlowA),
    head: 11,
    glow: 7 * midFlowA,
  });
  // Live intermediate density snapshot moving along the center bridge
  const xsM: number[] = [];
  const ysM: number[] = [];
  const curT = mix(0.12, 0.92, morphT);
  for (let i = 0; i <= 54; i++) {
    const u = i / 54;
    const xVal = mix(-2.8, 2.8, u);
    xsM.push(mix(densMidX0 + 30, densMidX1 - 30, u));
    ysM.push(densBaseY - 12 - marginalPdf1D(xVal, curT) * 205);
  }
  drawDensityArea(g, xsM, ysM, densBaseY - 12, P.lightCyan, {
    fillAlpha: 0.2,
    st: 2.2,
    a: densA * mix(0.35, 0.9, midFlowA),
    glow: 5,
    main: false,
  });
  g.text('Dissolve to Noise', 960, densBaseY - 128, 22, 'anchor', {
    color: P.gloss,
    a: midFlowA,
  });
};

// ===========================================================================
// s23 · Defining Reverse Time tau (2367f · stableFrames: [1126, 2012])
// ===========================================================================
const s23_defining_reverse_time_tau: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  const railX0 = 310;
  const railX1 = 1610;
  const topY = 250;
  const botY = 710;

  // Cursor sweeps backward from right (tau=0, t=T) to left (tau=T, t=0) during f=1470..2260
  const tauSweep = ease((f - 1470) / 790);
  // Before f=1470, rest smoothly near t=0.68 (tau=0.32) during setup, then glide to tau=0 at f=1350..1460
  const setupPos = mix(0.28, 1.0, ease((f - 1060) / 360));
  const tPos = f < 1470 ? setupPos : mix(1.0, 0.0, tauSweep);
  const cursorX = mix(railX0, railX1, tPos);

  // Upper track: Original Clock t : 0 -> T (left to right)
  g.line([railX0, topY, railX1, topY], P.cyan, 3.2, intro, true, true, false, 8);
  g.line([railX0, topY - 10, railX0, topY + 10], P.cyan, 2.2, intro, false, false);
  g.line([railX1, topY - 10, railX1, topY + 10], P.cyan, 2.2, intro, false, false);
  g.tex('t = 0', railX0, topY - 34, 26, 'formula', {color: P.cyan, a: intro});
  g.tex('t = T', railX1, topY - 34, 26, 'formula', {color: P.cyan, a: intro});
  g.text('Original Clock', railX0 - 40, topY, 24, 'anchor', {color: P.cyan, a: intro, align: 'right'});

  // Lower track: Reversed Clock tau : 0 -> T (right to left, so tau = T - t!)
  const revRailA = onAt(b, 770, 55);
  g.line([railX1, botY, railX0, botY], P.gold, 3.2, revRailA, true, true, false, 8);
  g.line([railX0, botY - 10, railX0, botY + 10], P.gold, 2.2, revRailA, false, false);
  g.line([railX1, botY - 10, railX1, botY + 10], P.gold, 2.2, revRailA, false, false);
  g.tex('\\tau = T', railX0, botY + 38, 26, 'formula', {color: P.gold, a: revRailA});
  g.tex('\\tau = 0', railX1, botY + 38, 26, 'formula', {color: P.gold, a: revRailA});
  g.text('Reversed Clock', railX0 - 40, botY, 24, 'anchor', {color: P.gold, a: revRailA, align: 'right'});

  // Clean endpoint labels: Clean Data on left, Pure Noise on right
  g.text('Clean Data', railX0, botY + 82, 22, 'anchor', {color: P.lightCyan, a: onAt(b, 1980, 45)});
  g.text('Pure Noise', railX1, botY + 82, 22, 'anchor', {color: P.gold, a: onAt(b, 1980, 45)});

  // Central trajectory & marginal density band between the two clocks (y = 320..640)
  const bandTop = 335;
  const bandBot = 625;
  const bandMid = (bandTop + bandBot) * 0.5;
  const yMap = (xVal: number) => bandMid - xVal * 44;

  // Endpoint vertical densities on left (p_0) and right (p_T)
  drawVerticalDensity(
    g,
    railX0 - 10,
    bandTop,
    bandBot,
    v => marginalPdf1D(v, 0),
    [-3.1, 3.1],
    130,
    -1,
    P.cyan,
    {fillAlpha: 0.28, st: 2.6, a: intro, glow: 8, main: true},
  );
  drawVerticalDensity(
    g,
    railX1 + 10,
    bandTop,
    bandBot,
    v => marginalPdf1D(v, 1),
    [-3.1, 3.1],
    185,
    1,
    P.gold,
    {fillAlpha: 0.24, st: 2.6, a: intro * 0.9, glow: 7, main: true},
  );

  // Subtle translucent trajectories running between t=0 and t=T
  for (let i = 0; i < 14; i++) {
    const pd = FORWARD_PATHS[i];
    const pts: Point[] = [];
    for (let k = 0; k <= N_SDE_STEPS; k++) {
      pts.push([mix(railX0, railX1, k / N_SDE_STEPS), yMap(pd.xs[k])]);
    }
    const isHero = i === 3;
    g.path(pts, isHero ? P.cyan : P.blue, isHero ? 2.6 : 1.3, intro * (isHero ? 0.65 : 0.22), isHero, false, isHero ? 6 : 0);

    // Highlight reversed segment from right (t=T) back to cursorX during reverse sweep
    if (isHero && revRailA > 0.05) {
      const kCur = Math.round(tPos * N_SDE_STEPS);
      const revPts: Point[] = [];
      for (let k = N_SDE_STEPS; k >= kCur; k--) {
        revPts.push([mix(railX0, railX1, k / N_SDE_STEPS), yMap(pd.xs[k])]);
      }
      if (revPts.length >= 2) {
        g.path(revPts, P.gold, 3.6, revRailA * 0.96, false, false, 11);
      }
    }
  }

  // Synchronized vertical golden cursor connecting top t and bottom tau = T - t
  const cursorA = onAt(b, 140, 40);
  g.line([cursorX, topY, cursorX, botY], P.gold, 2.4, cursorA * 0.85, false, true, true, 8);
  drawGlowDot(g, cursorX, topY, 8.5, P.cyan, {a: cursorA, glow: 10});
  drawGlowDot(g, cursorX, botY, 8.5, P.gold, {a: cursorA * revRailA, glow: 10});

  // Live marginal density slice p_{t}(x) riding along the cursor!
  const sliceDir: 1 | -1 = tPos > 0.72 ? -1 : 1;
  drawVerticalDensity(
    g,
    cursorX,
    bandTop,
    bandBot,
    v => marginalPdf1D(v, tPos),
    [-3.1, 3.1],
    145,
    sliceDir,
    P.white,
    {fillAlpha: 0.22, st: 2.6, a: cursorA * 0.92, glow: 8, steps: 48},
  );
  // Dynamic slice label cleanly offset away from endpoints
  const sliceLabelX = Math.max(railX0 + 85, Math.min(railX1 - 85, cursorX + sliceDir * 72));
  g.tex(
    f < 1060 ? 'p_t(x)' : 'p_{T-\\tau}(x)',
    sliceLabelX,
    bandTop - 22,
    26,
    'formula',
    {color: P.white, a: cursorA * 0.95},
  );

  // Center-top defining equation: Y_tau = X_{T - tau} (writes f=1040..1100, complete well before stableFrame=1126!)
  const eqA = onAt(b, 1035, 24);
  const eqW = onAt(b, 1040, 62);
  g.tex(
    `\\textcolor{${P.gold}}{Y_\\tau} = \\textcolor{${P.cyan}}{X_{T - \\tau}}, \\qquad t = T - \\tau`,
    960,
    118,
    46,
    'formula',
    {color: P.white, a: eqA, write: eqW, glow: 5},
  );
};

// ===========================================================================
// s24 · Question #2: Why Reverse Drift Alone Fails (2347f + 180f hold)
// stableFrames: [1102, 1995]
// CRITICAL: Keep (880..1040, 770..885) 100% CLEAR for #FFD43B countdown arc!
// ===========================================================================
const s24_reverse_drift_not_enough_question: Draw = (g, b) => {
  // Freeze smoothly before speechEnd (2347) so 180f hold window has zero shimmer!
  const f = Math.min(b.frame, 2320);
  const intro = b.intro(0.45);

  const xL = 175;
  const xR = 1745;
  // Upper panel: Deterministic ODE (y = 118..410)
  // Lower panel: Noisy SDE (y = 450..742)  -> bottom is 742, leaving y=770..885 completely spotless!
  const topY0 = 128;
  const topY1 = 408;
  const topMid = (topY0 + topY1) * 0.5;

  const botY0 = 454;
  const botY1 = 738;
  const botMid = (botY0 + botY1) * 0.5;

  // Subtle horizontal divider separating top ODE stage from bottom SDE stage
  const botPanelA = onAt(b, 1140, 48);
  g.line([xL, 431, xR, 431], P.axis, 1.4, intro * mix(0.25, 0.7, botPanelA), false, true, true);

  // Subtle vertical start (t=0) and end (t=T) reference rails spanning both panels (main: true)
  const xStart = 350;
  const xEnd = 1520;
  g.line([xStart, topY0 + 18, xStart, botY1 - 12], P.axis, 1.4, intro * 0.45, false, true, true);
  g.line([xEnd, topY0 + 18, xEnd, botY1 - 12], P.axis, 1.4, intro * 0.45, false, true, true);
  g.tex('t = 0', xStart, topY0 - 6, 23, 'formula', {color: P.gloss, a: intro * 0.85});
  g.tex('t = T', xEnd, topY0 - 6, 23, 'formula', {color: P.gloss, a: intro * 0.85});

  // -------------------------------------------------------------------------
  // TOP PANEL: Deterministic ODE (g = 0) — negating f -> -f retraces exactly!
  // -------------------------------------------------------------------------
  const odeA = intro * mix(1, 0.52, botPanelA);
  g.text('Deterministic ODE', 100, topY0 + 26, 24, 'anchor', {color: P.cyan, a: odeA, align: 'left'});
  const odeEqW = onAt(b, 350, 56);
  g.tex(`dX_t = \\textcolor{${P.cyan}}{f(X_t, t)}\\,dt`, xR, topY0 + 26, 28, 'formula', {
    color: P.white,
    a: odeA * onAt(b, 340, 24),
    align: 'right',
    write: odeEqW,
  });

  // Smooth deterministic ODE vector field grid (flips smoothly from +f cyan to -f green at f=690..870)
  const flipT = ease((f - 690) / 150);
  const [fwdColA, revColA] = [1 - flipT, flipT];
  const nCols = 9;
  const nRows = 3;
  for (let c = 0; c < nCols; c++) {
    for (let r = 0; r < nRows; r++) {
      const gx = mix(xStart + 70, xEnd - 70, c / (nCols - 1));
      const gy = mix(topY0 + 75, topY1 - 55, r / (nRows - 1));
      const dy = -(gy - topMid) * 0.16;
      const len = 42;
      const angFwd = Math.atan2(dy, len);
      const ang = angFwd + Math.PI * flipT;
      const vx = Math.cos(ang) * 34;
      const vy = Math.sin(ang) * 34;
      if (fwdColA > 0.01) {
        drawVectorArrow(g, gx - vx * 0.5, gy - vy * 0.5, gx + vx * 0.5, gy + vy * 0.5, P.cyan, {
          st: 2.0,
          a: odeA * 0.55 * fwdColA,
          head: 7,
        });
      }
      if (revColA > 0.01) {
        drawVectorArrow(g, gx - vx * 0.5, gy - vy * 0.5, gx + vx * 0.5, gy + vy * 0.5, P.green, {
          st: 2.0,
          a: odeA * 0.65 * revColA,
          head: 7,
        });
      }
    }
  }

  // Deterministic particle trajectories: move forward (320..650), then retrace EXACTLY back (870..1100)
  const odeFwdProg = ease((f - 320) / 310);
  const odeBackProg = ease((f - 870) / 210);
  const odeT = f < 870 ? odeFwdProg : mix(1, 0, odeBackProg);
  const odeStarts = [-1.45, -1.05, 0.95, 1.38];
  for (let i = 0; i < odeStarts.length; i++) {
    const y0v = odeStarts[i];
    const pts: Point[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const sx = mix(xStart, xEnd, u);
      const val = y0v * Math.exp(-0.95 * u);
      pts.push([sx, topMid - val * 62]);
    }
    drawPartialPath(g, pts, odeFwdProg, P.cyan, {st: 2.4, a: odeA * 0.45, main: i === 0});
    if (odeBackProg > 0.01) {
      // Exact green retrace right on top of the cyan path
      const revPts = [...pts].reverse();
      drawPartialPath(g, revPts, odeBackProg, P.green, {st: 3.0, a: odeA * 0.92, glow: 8});
    }
    const curX = mix(xStart, xEnd, odeT);
    const curY = topMid - y0v * Math.exp(-0.95 * odeT) * 62;
    drawGlowDot(g, curX, curY, 6.2, flipT > 0.5 ? P.green : P.cyan, {a: odeA, glow: 9});
  }

  // Crisp "-f : Exact Retrace" confirmation once retraced
  if (flipT > 0.1) {
    g.tex('-f', 960, topY0 + 26, 30, 'formula', {color: P.green, a: odeA * flipT});
    g.text('Exact Retrace', xStart - 24, topMid, 22, 'anchor', {
      color: P.green,
      a: odeA * onAt(b, 990, 35),
      align: 'right',
    });
  }

  // -------------------------------------------------------------------------
  // BOTTOM PANEL: Noisy SDE (g > 0) — negating f -> -f causes cloud to DIVERGE!
  // -------------------------------------------------------------------------
  if (botPanelA > 0.005) {
    g.text('Noisy SDE', 100, botY0 + 28, 24, 'anchor', {color: P.gold, a: botPanelA, align: 'left'});
    const sdeEqW = onAt(b, 1210, 58);
    g.tex(
      `dX_t = f\\,dt + \\textcolor{${P.gold}}{g(t)\\,dW_t}`,
      xR,
      botY0 + 28,
      28,
      'formula',
      {color: P.white, a: botPanelA * onAt(b, 1205, 22), align: 'right', write: sdeEqW},
    );

    // Target clean data bimodal density at left (t=0) that we WANT to reconstruct
    drawVerticalDensity(
      g,
      xStart - 6,
      botY0 + 42,
      botY1 - 14,
      v => marginalPdf1D(v, 0),
      [-3.1, 3.1],
      110,
      -1,
      P.cyan,
      {fillAlpha: 0.25, st: 2.4, a: botPanelA * 0.9, glow: 6, main: true},
    );

    // Forward diffusion outward into wide Gaussian cloud at right (1440..1760)
    const sdeFwd = ease((f - 1440) / 300);
    // Attempted naive reversal with -f + g dW_t (1850..2260): variance EXPANDS instead of shrinking!
    const sdeFail = ease((f - 1850) / 380);

    // Right Gaussian cloud at t=T
    drawVerticalDensity(
      g,
      xEnd + 6,
      botY0 + 42,
      botY1 - 14,
      v => marginalPdf1D(v, 1),
      [-3.1, 3.1],
      145,
      1,
      P.gold,
      {fillAlpha: 0.22, st: 2.4, a: botPanelA * sdeFwd, glow: 6, main: true},
    );

    // Forward paths (dimmed once naive reversal begins)
    for (let i = 0; i < 12; i++) {
      const pd = FORWARD_PATHS[i];
      const pts: Point[] = [];
      for (let k = 0; k <= N_SDE_STEPS; k += 2) {
        pts.push([mix(xStart, xEnd, k / N_SDE_STEPS), botMid - pd.xs[k] * 40]);
      }
      drawPartialPath(g, pts, sdeFwd, P.gold, {
        st: 1.4,
        a: botPanelA * mix(0.45, 0.16, sdeFail),
      });
    }

    // Naive reversal trajectories: start from wide Gaussian cloud at xEnd, run left under -f + g dW_t -> EXPLODE wider!
    if (sdeFail > 0.01) {
      for (let i = 0; i < 14; i++) {
        const seeds = S24_NOISE_SEEDS[i];
        const pts: Point[] = [];
        let yv = (i / 13 - 0.5) * 2.5 + seeds[0] * 0.28;
        const steps = 48;
        const dt = 1 / steps;
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          const sx = mix(xEnd, xStart, u);
          const py = Math.max(botY0 + 48, Math.min(botY1 - 14, botMid - yv * 30));
          pts.push([sx, py]);
          // Naive -f pushes outward AND noise adds more variance!
          yv = yv + 0.34 * yv * dt + 0.72 * Math.sqrt(dt) * seeds[k + 1];
        }
        const tip = drawPartialPath(g, pts, sdeFail, P.coral, {
          st: 2.1,
          a: botPanelA * 0.82,
          glow: 6,
          main: i === 0,
        });
        if (tip) {
          drawGlowDot(g, tip[0], tip[1], 4.5, P.coral, {a: botPanelA * 0.9, glow: 6});
        }
      }

      // Blown-out diverging distribution envelope on the left (misses bimodal cyan target!)
      const divEnvA = ease((sdeFail - 0.55) / 0.45);
      drawVerticalDensity(
        g,
        xStart + 6,
        botY0 + 38,
        botY1 - 12,
        v => normPdf(v, 0, 2.25),
        [-3.1, 3.1],
        215,
        1,
        P.coral,
        {fillAlpha: 0.24, st: 2.8, a: botPanelA * divEnvA, glow: 8},
      );

      // Clear coral label well above y=770
      g.text('Cloud Diverges', 960, botY0 + 28, 25, 'anchor', {
        color: P.coral,
        a: botPanelA * onAt(b, 2060, 42),
        weight: 700,
      });
    }
  }
};

// ===========================================================================
// s25 · Anderson's Theorem 14.4.1 & 3D Score Vector Field Spectacle (2578f)
// stableFrames: [1210, 2191]
// ===========================================================================
const s25_anderson_theorem_score_reveal: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Smooth monotonic 3D camera sweep (ZERO periodic sine oscillation!)
  const orbitT = ease(f / 2578);
  const cam = makeCam3D({
    yaw: mix(-0.62, -0.34, orbitT),
    pitch: mix(0.28, 0.25, orbitT),
    dist: 8.4,
    cx: 960,
    cy: 488,
    scale: 1540,
    target: [0, 0, 0.42],
  });

  // Reverse-time progress tau: 0 -> T sharpens the 3D density peaks!
  const sharp = ease((f - 360) / 1950);
  const surfA = intro * 0.96;

  // Base 3D coordinate grid (z = 0)
  drawGrid3D(g, cam, {
    xRange: [-2.55, 2.55],
    yRange: [-1.9, 1.9],
    z: 0,
    stepX: 0.6375,
    stepY: 0.475,
    color: P.blue,
    borderColor: P.cyan,
    a: surfA * 0.26,
    borderAlpha: surfA * 0.78,
    st: 1.3,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-2.55, 2.55],
    yRange: [-1.9, 1.9],
    zRange: [0, 1.45],
    origin: [-2.55, -1.9, 0],
    ticks: 4,
    color: P.gloss,
    a: surfA * 0.82,
    st: 1.9,
    main: true,
  });

  // Translucent 3D marginal density mountain z = p_{T-tau}(x_1, x_2)
  const heightGain = 2.75;
  drawSurface3D(
    g,
    cam,
    (u, v) => Math.min(1.42, density2D(u, v, sharp) * heightGain),
    [-2.45, 2.45],
    [-1.85, 1.85],
    {
      nu: 26,
      nv: 24,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: surfA * 0.56,
      shadeStrength: 0.52,
      yMaxScreen: 865,
      main: true,
    },
  );

  // Golden 3D Score Vector Field grad_x log p_{T-tau}(x) igniting over the landscape (f=1540..2578)
  const scoreFieldA = onAt(b, 1520, 75);
  if (scoreFieldA > 0.01) {
    const nGrid = 7;
    for (let ix = 0; ix < nGrid; ix++) {
      for (let iy = 0; iy < nGrid; iy++) {
        const x = mix(-1.85, 1.85, ix / (nGrid - 1));
        const y = mix(-1.85, 1.85, iy / (nGrid - 1));
        const [sx, sy] = score2D(x, y, sharp);
        const mag = Math.hypot(sx, sy);
        if (mag < 0.22) continue;
        const capLen = Math.min(0.36, 0.14 + 0.09 * mag) * scoreFieldA;
        const nx = (sx / mag) * capLen;
        const ny = (sy / mag) * capLen;
        const z0 = Math.min(1.42, density2D(x, y, sharp) * heightGain) + 0.03;
        const z1 = Math.min(1.42, density2D(x + nx, y + ny, sharp) * heightGain) + 0.03;
        const p0 = cam.project([x, y, z0]);
        const p1 = cam.project([x + nx, y + ny, z1]);
        if (p0.visible && p1.visible && p0.y < 860 && p1.y < 860) {
          drawVectorArrow(g, p0.x, p0.y, p1.x, p1.y, P.gold, {
            st: 2.1,
            a: scoreFieldA * clamp(0.45 + 0.32 * mag),
            head: 7,
            glow: 7,
          });
        }
      }
    }
  }

  // Luminous reverse-diffusion trajectories pulled uphill onto the twin peaks (f=1680..2560)
  const trajProg = ease((f - 1660) / 860);
  if (trajProg > 0.01) {
    for (let i = 0; i < SCORE_TRAJS_2D.length; i++) {
      const tr = SCORE_TRAJS_2D[i].pts;
      const maxIdx = Math.max(1, Math.floor(trajProg * (tr.length - 1)));
      const pts3: Vec3[] = [];
      for (let k = 0; k <= maxIdx; k++) {
        const [tx, ty] = tr[k];
        const tz = Math.min(1.42, density2D(tx, ty, sharp) * heightGain) + 0.04;
        pts3.push([tx, ty, tz]);
      }
      drawCurve3D(g, cam, pts3, P.gold, {
        st: i % 3 === 0 ? 2.5 : 1.7,
        a: 0.72 * onAt(b, 1660 + (i % 5) * 18, 36),
        glow: i % 3 === 0 ? 8 : 3,
      });
      const tip3 = pts3[pts3.length - 1];
      const tip2 = cam.project(tip3);
      if (tip2.visible && tip2.y < 860) {
        drawGlowDot(g, tip2.x, tip2.y, 4.8, P.white, {a: 0.92, glow: 10});
      }
    }
  }

  // Top-center Theorem 14.4.1 (Eq. 14.32) — writes f=1070..1155, complete well before stableFrame=1210!
  const eqA = onAt(b, 1065, 22);
  const eqW = onAt(b, 1070, 82);
  g.tex(`dY_\\tau = \\Big[-f(Y_\\tau, T-\\tau) + \\textcolor{${P.gold}}{g(T-\\tau)^2 \\nabla_x \\log p_{T-\\tau}(Y_\\tau)}\\Big]\\,d\\tau + g(T-\\tau)\\,d\\bar{W}_\\tau`, 960, 118, 33, 'formula', {
    color: P.white,
    a: eqA,
    write: eqW,
    glow: 4,
  });

  // Sparse museum labels
  g.text('Anderson (1982)', 110, 62, 24, 'anchor', {color: P.gold, a: onAt(b, 40, 35), align: 'left'});
  g.text('Theorem 14.4.1', 1810, 62, 24, 'anchor', {color: P.gloss, a: onAt(b, 200, 35), align: 'right'});

  const scoreGlow = smoothPulse(f, 1600, 2550, 35);
  g.tex(
    `\\nabla_x \\log p_{T-\\tau}(x)`,
    1640,
    245,
    30,
    'formula',
    {color: P.gold, a: scoreFieldA, glow: 8 * scoreGlow},
  );
  g.text('Score Field', 1640, 286, 22, 'anchor', {color: P.gold, a: scoreFieldA * 0.9});

  // Surface axis label on left side
  g.tex('p_{T-\\tau}(x)', 255, 250, 30, 'formula', {color: P.cyan, a: surfA * 0.95});
};

export const scenesPartA: Record<string, Draw> = {
  s21_forward_sde_wiener,
  s22_drift_and_diffusion_dictionary,
  s23_defining_reverse_time_tau,
  s24_reverse_drift_not_enough_question,
  s25_anderson_theorem_score_reveal,
};
