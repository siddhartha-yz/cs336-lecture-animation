// Stanford CS229 L07 · Act 2 (Exact Mathematical Decomposition: Noise, Bias^2 & Variance)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - ZERO Chinese characters anywhere on the 1920x1080 canvas (`on_screen_terms: "en"`).
//   - ZERO animation jitter: locked 2D camera, 0 idle sine oscillation, 60-frame static-shimmer = 0.
//   - ZERO PPT headers/footers/banners/wireframe cards/g.glass(); pure commanding geometry + single color-linked g.tex.
//   - NO cotton-paper plate in Act 2 (cotton-paper plates live in Act 1 s09, Act 3 s25, Act 6 s55).
//   - Question #1 (s14) holds cleanly with (960, 831) spotless for the 180f #FFD43B countdown ring.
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
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ENSEMBLE_24,
  ENSEMBLE_AT_X0,
  HBAR_AT_X0,
  S11_EPSILON,
  S11_TRAIN_POINTS,
  S11_Y_OBS,
  S12_HS_BARS,
  S12_MINI_CLUSTERS,
  S19_SIGMA2,
  S20_DATA_PTS,
  TEST_HSTAR_X0,
  TEST_X0,
  bestLinearH,
  gaussianPdf,
  hBarEnsemble,
  hStar,
  s11FittedH,
  s19MseSurface,
  s19RegPath,
  s20RegularizedCurve,
  s20WigglyCurve,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// Helper: draw a crisp vector padlock icon (no emoji, 100% pure PALETTE strokes)
function drawPadlock(g: Stage, cx: number, cy: number, s: number, color: string, a: number) {
  if (a <= 0.005) return;
  const bw = s * 1.15;
  const bh = s * 0.88;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.25;
  // Shackle arch
  const arch: Point[] = [];
  const r = s * 0.34;
  for (let i = 0; i <= 14; i++) {
    const th = Math.PI + (i / 14) * Math.PI;
    arch.push([cx + Math.cos(th) * r, by + Math.sin(th) * r - s * 0.04]);
  }
  g.path([[cx - r, by + 2], ...arch, [cx + r, by + 2]], color, 2.8, a, false, false, 6);
  // Lock body
  g.gradRect([bx, by, bw, bh], P.gold, P.orange, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.9,
    glow: 8,
    main: false,
  });
  // Keyhole dot
  g.dot(cx, by + bh * 0.48, s * 0.12, P.bg, a, false, 0);
}

// Helper: draw a smooth closed organic hypothesis-class contour around (cx, cy)
function makeBlobPoints(cx: number, cy: number, rx: number, ry: number, segs = 72): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const mod = 1 + 0.11 * Math.cos(2 * th - 0.5) + 0.07 * Math.sin(3 * th + 0.4) - 0.04 * Math.cos(4 * th);
    pts.push([cx + Math.cos(th) * rx * mod, cy + Math.sin(th) * ry * mod]);
  }
  return pts;
}

// Helper: draw a crisp vertical curly-like mathematical brace on right or left of [y0, y1]
function drawVerticalSpan(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  color: string,
  a: number,
  glow = 6,
) {
  if (a <= 0.005 || Math.abs(y1 - y0) < 4) return;
  const dir = side === 'right' ? 1 : -1;
  const mid = (y0 + y1) * 0.5;
  const tick = 12 * dir;
  const nose = 10 * dir;
  g.path(
    [
      [x, y0],
      [x + tick, y0],
      [x + tick, mid - 8],
      [x + tick + nose, mid],
      [x + tick, mid + 8],
      [x + tick, y1],
      [x, y1],
    ],
    color,
    2.6,
    a,
    false,
    false,
    glow,
  );
}

// ===========================================================================
// s01 · s11_thought_experiment_protocol (2966f)
// Four-step frameless horizontal pipeline + lower 2D coordinate theater with
// live geometric squared-error area square (y - h_S(x))^2.
// ===========================================================================
function s11ThoughtExperimentProtocol(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPipe = on(b, 'fourStep', 44);
  const tFix = on(b, 'fixX', 48);
  const tDraw = on(b, 'drawS', 54);
  const tFit = on(b, 'fitHs', 54);
  const tFresh = on(b, 'freshY', 48);
  const tSq = on(b, 'sqLoss', 48);

  // --- Upper Horizontal 4-Node Frameless Protocol Flow (y = 148..290) ---
  const nodeY = 198;
  const xs = [260, 725, 1190, 1655] as const;
  const stageAlphas = [
    Math.max(intro * 0.42, tFix),
    Math.max(tPipe * 0.32, tDraw),
    Math.max(tPipe * 0.28, tFit),
    Math.max(tPipe * 0.24, Math.max(tFresh, tSq)),
  ] as const;
  const stageColors = [P.gold, P.cyan, P.lightCyan, P.coral] as const;

  // Connecting curved arrows between the 4 stages
  for (let i = 0; i < 3; i++) {
    const flowT = i === 0 ? tDraw : i === 1 ? tFit : tFresh;
    const baseA = Math.max(tPipe * 0.24, flowT * 0.9);
    if (baseA <= 0.005) continue;
    const xA = xs[i] + 62;
    const xB = xs[i + 1] - 62;
    const xm = (xA + xB) * 0.5;
    g.bezier([xA, nodeY], [xm - 45, nodeY - 34], [xm + 45, nodeY - 34], [xB, nodeY], stageColors[i + 1], {
      st: 3.0,
      a: baseA,
      t: Math.max(tPipe * 0.45, flowT),
      arrow: true,
      glow: 8 * flowT,
      main: true,
    });
  }

  // Node 1: Fix x
  drawRing(g, xs[0], nodeY, 44, P.gold, {st: 3.0, a: stageAlphas[0], glow: 12 * tFix, main: true});
  g.tex(`\\textcolor{${P.gold}}{x}`, xs[0], nodeY, 36, 'formula', {a: stageAlphas[0]});
  safeText(g, 'Fix', xs[0], nodeY - 68, 22, 'anchor', {color: P.gold, a: stageAlphas[0]});

  // Node 2: Draw S
  drawRing(g, xs[1], nodeY, 44, P.cyan, {st: 3.0, a: stageAlphas[1], glow: 12 * tDraw, main: true});
  g.tex(`\\textcolor{${P.cyan}}{S}`, xs[1], nodeY, 36, 'formula', {a: stageAlphas[1]});
  safeText(g, 'Draw', xs[1], nodeY - 68, 22, 'anchor', {color: P.cyan, a: stageAlphas[1]});
  if (tDraw > 0.005) {
    g.tex(`\\{(x^{(i)}, y^{(i)})\\}_{i=1}^{n}`, xs[1], nodeY + 72, 24, 'formula', {
      color: P.lightCyan,
      a: tDraw * 0.9,
      write: tDraw,
    });
  }

  // Node 3: Fit h_S
  drawRing(g, xs[2], nodeY, 44, P.lightCyan, {st: 3.0, a: stageAlphas[2], glow: 12 * tFit, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{h_S}`, xs[2], nodeY, 34, 'formula', {a: stageAlphas[2]});
  safeText(g, 'Fit', xs[2], nodeY - 68, 22, 'anchor', {color: P.lightCyan, a: stageAlphas[2]});
  if (tFit > 0.005) {
    safeText(g, 'OLS / Poly / NN', xs[2], nodeY + 72, 20, 'gloss', {color: P.gloss, a: tFit * 0.8});
  }

  // Node 4: Test Loss
  drawRing(g, xs[3], nodeY, 44, P.coral, {
    st: 3.0,
    a: stageAlphas[3],
    glow: 14 * Math.max(tFresh, tSq),
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{y}`, xs[3], nodeY, 36, 'formula', {a: stageAlphas[3]});
  safeText(g, 'Test Loss', xs[3], nodeY - 68, 22, 'anchor', {color: P.coral, a: stageAlphas[3]});

  // --- Lower Left 2D Coordinate Theater (x: 135..1125, y: 365..820) ---
  const ax = createAxes2D({
    x0: 140,
    y0: 810,
    x1: 1120,
    y1: 365,
    xRange: [-2.7, 2.7],
    yRange: [0.2, 3.6],
  });
  drawAxes2D(g, ax, {
    a: Math.max(intro * 0.8, tFix),
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.1,
    xGlowColor: P.gold,
    xGlow: tFix * (1 - 0.55 * tDraw),
    main: true,
  });
  g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 32, ax.y0, 28, 'formula', {a: intro, align: 'left'});
  g.tex(`\\textcolor{${P.gloss}}{y}`, ax.x0, ax.y1 - 34, 28, 'formula', {a: intro});

  // Faint true parabola h*(x) rising smoothly when y = h*(x) + epsilon is introduced
  const hStarA = Math.max(tDraw * 0.24, tFresh * 0.85);
  if (hStarA > 0.005) {
    drawCurve2D(g, ax, hStar, {
      color: P.gold,
      st: 2.8,
      a: hStarA,
      t: Math.max(tDraw, tFresh),
      dashed: true,
      glow: 8 * tFresh,
      xMin: -2.55,
      xMax: 2.55,
      main: false,
    });
    if (tFresh > 0.15) {
      g.tex(`\\textcolor{${P.gold}}{h^*(x)}`, ax.px(-2.15), ax.py(hStar(-2.15)) - 26, 26, 'formula', {
        a: ease((tFresh - 0.15) / 0.6),
      });
    }
  }

  // Fixed vertical test ruler at x = TEST_X0
  const px0 = ax.px(TEST_X0);
  if (tFix > 0.005) {
    const topRuler = mix(ax.y0, ax.y1 + 12, tFix);
    g.line([px0, ax.y0, px0, topRuler], P.gold, 2.2, tFix * 0.72, false, true, true, 8 * tFix);
    drawGlowDot(g, px0, ax.y0, 6.2, P.gold, {a: tFix, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{x}`, px0, ax.y0 + 38, 28, 'formula', {a: tFix});
  }

  // Random training sample S = {(x^(i), y^(i))}_{i=1}^n blossoming in cyan wave
  if (tDraw > 0.005) {
    S11_TRAIN_POINTS.forEach(([sx, sy], idx) => {
      const delay = (idx / S11_TRAIN_POINTS.length) * 0.52;
      const app = ease((tDraw - delay) / 0.48);
      if (app <= 0.005) return;
      drawGlowDot(g, ax.px(sx), ax.py(sy), mix(2.2, 5.8, app), P.cyan, {
        a: app * mix(0.88, 0.52, tSq),
        glow: 8,
        coreRatio: 0.34,
      });
    });
  }

  // Fitted hypothesis h_S(x) sweeping smoothly across plot
  if (tFit > 0.005) {
    drawCurve2D(g, ax, s11FittedH, {
      color: P.lightCyan,
      st: 3.8,
      a: clamp(tFit * 1.4),
      t: tFit,
      glow: 12,
      xMin: -2.55,
      xMax: 2.55,
      main: true,
    });
    const pyPred = ax.py(s11FittedH(TEST_X0));
    const predDotA = ease((tFit - 0.45) / 0.45);
    if (predDotA > 0.005) {
      drawGlowDot(g, px0, pyPred, 7.2, P.lightCyan, {a: predDotA, glow: 12, main: true});
      g.tex(`\\textcolor{${P.lightCyan}}{h_S(x)}`, px0 - 20, pyPred + 26, 26, 'formula', {
        a: predDotA,
        align: 'right',
      });
    }
  }

  // Fresh noisy test observation y = h*(x) + epsilon + geometric squared-loss square!
  const pyTrue = ax.py(TEST_HSTAR_X0);
  const pyObs = ax.py(S11_Y_OBS);
  const pyPred = ax.py(s11FittedH(TEST_X0));
  if (tFresh > 0.005) {
    drawGlowDot(g, px0, pyTrue, 6.2, P.gold, {a: tFresh, glow: 10});
    const curY = mix(pyTrue, pyObs, tFresh);
    g.line([px0, pyTrue, px0, curY], P.coral, 3.0, tFresh, true, false, false, 10);
    if (tFresh > 0.5) {
      const obsA = ease((tFresh - 0.5) / 0.45);
      drawGlowDot(g, px0, pyObs, 7.6, P.coral, {a: obsA, glow: 14, main: true});
      g.tex(`\\textcolor{${P.coral}}{y}`, px0 - 22, pyObs - 14, 28, 'formula', {
        a: obsA,
        align: 'right',
      });
      g.tex(`\\textcolor{${P.coral}}{+\\epsilon}`, px0 - 20, (pyTrue + pyObs) * 0.5, 24, 'formula', {
        a: obsA * 0.92,
        align: 'right',
      });
    }
  }

  // Geometric squared error square attached directly to the vertical segment [pyObs, pyPred]
  if (tSq > 0.005) {
    const side = Math.abs(pyPred - pyObs);
    const sqTop = Math.min(pyObs, pyPred);
    const wCur = side * tSq;
    g.gradRect([px0, sqTop, wCur, side], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 2.6,
      a: tSq * 0.44,
      glow: 12 * tSq,
      main: true,
    });
    g.line([px0, pyObs, px0, pyPred], P.white, 3.2, tSq * 0.92, false, false, false, 8);
    if (tSq > 0.55) {
      g.tex(`\\textcolor{${P.coral}}{\\text{Area}}`, px0 + side + 18, sqTop + side * 0.5, 22, 'formula', {
        a: ease((tSq - 0.55) / 0.45) * 0.92,
        align: 'left',
      });
    }
  }

  // --- Lower Right Floating Formula Theater (x: 1220..1830, y: 410..790) ---
  const rx = 1520;
  if (tFresh > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{y} \\;=\\; \\textcolor{${P.gold}}{h^*(x)} \\;+\\; \\textcolor{${P.coral}}{\\epsilon}`,
      rx,
      495,
      44,
      'formula',
      {a: clamp(tFresh * 1.5), write: tFresh, glow: 8},
    );
  }
  if (tSq > 0.005) {
    g.tex(`\\left(\\textcolor{${P.coral}}{y} \\;-\\; \\textcolor{${P.lightCyan}}{h_S(x)}\\right)^2`,
      rx,
      648,
      50,
      'formula',
      {a: clamp(tSq * 1.5), write: tSq, glow: 12},
    );
    safeText(g, 'Squared Prediction Loss', rx, 736, 23, 'gloss', {
      color: P.gloss,
      a: ease((tSq - 0.3) / 0.6),
    });
  }
}

// ===========================================================================
// s02 · s12_two_independent_randomness_sources (2711f)
// Top MSE(x) definition + Left complex random S -> h_S(x) engine +
// Right simple Gaussian epsilon bell + Center radiant S \perp \epsilon.
// ===========================================================================
function s12TwoIndependentRandomnessSources(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wMse = on(b, 'mseDef', 48);
  const tTwo = on(b, 'twoSrc', 42);
  const tSrcS = on(b, 'srcS', 48);
  const tOpt = on(b, 'optFlow', 54);
  const tHs = on(b, 'complexHs', 48);
  const tEps = on(b, 'srcEps', 48);
  const tGauss = on(b, 'gauss', 54);
  const wIndep = on(b, 'indep', 48);

  // --- Top Master Expectation Formula ---
  if (wMse > 0.005) {
    g.tex(`\\mathrm{MSE}(x) \\;=\\; \\mathbb{E}_{\\textcolor{${P.cyan}}{S},\\,\\textcolor{${P.coral}}{\\epsilon}}\\!\\left[\\,\\left(y - \\textcolor{${P.cyan}}{h_S(x)}\\right)^2\\,\\right]`,
      960,
      118,
      46,
      'formula',
      {a: clamp(wMse * 1.5), write: wMse, glow: 10},
    );
  }

  // --- Left Engine: Random Training Set S -> Optimization -> Complex Distribution h_S(x) ---
  const leftA = Math.max(intro * 0.35, tSrcS);
  safeText(g, 'Random S', 455, 218, 26, 'anchor', {color: P.cyan, a: leftA, weight: 700});

  // Five mini sample clouds S^(1)..S^(5) across top of left panel (x: 135..775, y: 278)
  const cloudXs = [175, 315, 455, 595, 735] as const;
  const optNodeY = 445;
  cloudXs.forEach((cx, ci) => {
    const delay = ci * 0.1;
    const ca = ease((tSrcS - delay) / 0.55) * leftA;
    if (ca <= 0.005) return;
    drawRing(g, cx, 286, 30, P.cyan, {st: 2.0, a: ca * 0.72, glow: 6, main: true});
    for (const [dx, dy] of S12_MINI_CLUSTERS[ci]) {
      g.dot(cx + dx * 16, 286 + dy * 14, 3.4, P.lightCyan, ca * 0.92, false, 4);
    }
    // Converging stochastic optimization bezier streams into central learner node
    if (tOpt > 0.005) {
      g.bezier([cx, 318], [cx, 378], [455, 382], [455, optNodeY - 34], ci % 2 === 0 ? P.cyan : P.purple, {
        st: 2.5,
        a: tOpt * 0.78,
        t: tOpt,
        arrow: true,
        glow: 7,
        main: true,
      });
    }
  });

  // Central learner optimization vortex ring (SGD / L-BFGS / Matrix Inv)
  if (tOpt > 0.005) {
    drawRing(g, 455, optNodeY, 34, P.purple, {st: 3.0, a: tOpt, glow: 12, main: true});
    drawRing(g, 455, optNodeY, 22, P.lightCyan, {st: 1.8, a: tOpt * 0.75, glow: 6});
    g.tex(`\\textcolor{${P.white}}{\\mathcal{A}(S)}`, 455, optNodeY, 24, 'formula', {a: tOpt});
    safeText(g, 'SGD / L-BFGS', 630, optNodeY, 21, 'gloss', {color: P.gloss, a: tOpt * 0.82});
  }

  // Jagged, complicated empirical distribution of h_S(x) predictions (y: 535..795)
  const baseLeftY = 790;
  const barX0 = 135;
  const barSpan = 640;
  if (tHs > 0.005) {
    g.line([455, optNodeY + 38, 455, 535], P.cyan, 2.8, tHs * 0.85, true, false, false, 8);
    g.line([barX0 - 16, baseLeftY, barX0 + barSpan + 16, baseLeftY], P.gloss, 2.2, tHs * 0.9, true, true);
    const bw = barSpan / S12_HS_BARS.length;
    S12_HS_BARS.forEach((hNorm, i) => {
      const ba = ease((tHs - i * 0.04) / 0.55);
      if (ba <= 0.005) return;
      const bh = hNorm * 225 * ba;
      const bx = barX0 + i * bw + 6;
      g.gradRect([bx, baseLeftY - bh, bw - 12, bh], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: ba * 0.86,
        glow: 6,
        main: true,
      });
    });
    g.tex(`\\textcolor{${P.cyan}}{h_S(x)}`, 455, 834, 30, 'formula', {a: tHs, glow: 6});
  }

  // --- Right Engine: Simple Zero-Mean Gaussian Test Noise epsilon ---
  const rightA = Math.max(tTwo * 0.25, tEps);
  safeText(g, 'Independent Noise', 1465, 218, 26, 'anchor', {color: P.coral, a: rightA, weight: 700});

  const bellAx = createAxes2D({
    x0: 1140,
    y0: 790,
    x1: 1790,
    y1: 425,
    xRange: [-3.2, 3.2],
    yRange: [0, 1.2],
  });
  if (rightA > 0.005) {
    // Clean horizontal axis centered at 0
    g.line([bellAx.x0, bellAx.y0, bellAx.x1 + 14, bellAx.y0], P.gloss, 2.2, rightA * 0.9, true, true);
    const zeroX = bellAx.px(0);
    g.line([zeroX, bellAx.y0, zeroX, bellAx.y1 - 8], P.axis, 1.8, rightA * 0.72, false, false, true);
    safeText(g, '0', zeroX, bellAx.y0 + 30, 22, 'number', {color: P.gloss, a: rightA * 0.9});

    // Translucent shaded Gaussian bell area + glowing coral outline
    const bellProg = Math.max(tEps * 0.45, tGauss);
    const steps = 64;
    const fillPts: Point[] = [[bellAx.px(-3.1), bellAx.y0]];
    for (let i = 0; i <= steps; i++) {
      const z = mix(-3.1, 3.1, i / steps);
      fillPts.push([bellAx.px(z), bellAx.py(gaussianPdf(z, 0.92) * bellProg)]);
    }
    fillPts.push([bellAx.px(3.1), bellAx.y0]);
    g.poly(fillPts, {fill: P.coral, fill2: P.orange, a: rightA * 0.34, fillAlpha: 1, main: true});

    drawCurve2D(g, bellAx, z => gaussianPdf(z, 0.92) * bellProg, {
      color: P.coral,
      st: 4.0,
      a: rightA,
      t: clamp(bellProg * 1.15),
      glow: 12 * tGauss,
      xMin: -3.1,
      xMax: 3.1,
      main: true,
    });

    // +- sigma width indicator
    if (tGauss > 0.25) {
      const ga = ease((tGauss - 0.25) / 0.55);
      const sigY = bellAx.py(gaussianPdf(0.92, 0.92));
      const sxL = bellAx.px(-0.92);
      const sxR = bellAx.px(0.92);
      g.line([sxL, sigY, sxR, sigY], P.gold, 2.2, ga * 0.9, false, false, false, 6);
      g.dot(sxL, sigY, 4.5, P.gold, ga, false, 6);
      g.dot(sxR, sigY, 4.5, P.gold, ga, false, 6);
      g.tex(`\\textcolor{${P.coral}}{\\epsilon} \\sim \\mathcal{N}(0,\\, \\textcolor{${P.coral}}{\\sigma^2})`, 1465, 318, 40, 'formula', {
        a: ga,
        write: ga,
        glow: 8,
      });
    }
    g.tex(`\\textcolor{${P.coral}}{\\epsilon}`, bellAx.x1 + 36, bellAx.y0, 32, 'formula', {
      a: rightA,
      align: 'left',
      glow: 6,
    });
  }

  // --- Central Luminous Independence Barrier: S \perp \epsilon ---
  const divA = Math.max(tTwo * 0.45, wIndep);
  if (divA > 0.005) {
    g.line([960, 225, 960, 425], P.axis, 2.0, divA * 0.72, false, false, true);
    g.line([960, 575, 960, 815], P.axis, 2.0, divA * 0.72, false, false, true);
  }
  if (wIndep > 0.005) {
    drawRing(g, 960, 500, 68, P.gold, {st: 3.2, a: wIndep, glow: 16 * wIndep, main: true});
    g.tex(`\\textcolor{${P.cyan}}{S} \\;\\perp\\; \\textcolor{${P.coral}}{\\epsilon}`,
      960,
      500,
      44,
      'formula',
      {a: clamp(wIndep * 1.6), write: wIndep, glow: 12},
    );
  }
}

// ===========================================================================
// s03 · s13_no_realizability_assumption_needed (2415f)
// Left-top function-space contour H with h* strictly OUTSIDE + perpendicular
// projection gap; Right-top parabola chased by straight line; Bottom 6-coord
// feature vector x with irrelevant coordinates smoothly dimmed.
// ===========================================================================
function s13NoRealizabilityAssumptionNeeded(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tQ1 = on(b, 'q1', 48);
  const tQ2 = on(b, 'q2', 48);
  const tNo = on(b, 'ansNo', 48);
  const tIgn = on(b, 'ignoreCoords', 54);
  const tMis = on(b, 'misspec', 54);
  const tEx = on(b, 'exist', 44);
  const tBill = on(b, 'biasBill', 48);

  // --- Upper Left: Function Space Hypothesis Class H with h* Outside (x: 110..910, y: 115..555) ---
  const blobCx = 420;
  const blobCy = 370;
  const blobPts = makeBlobPoints(blobCx, blobCy, 270, 152);
  const blobA = Math.max(intro * 0.75, tQ1);
  g.poly(blobPts, {fill: P.cyan, fill2: P.blue, line: P.cyan, st: 3.0, a: blobA * 0.24, fillAlpha: 1, main: true});
  g.path(blobPts, P.cyan, 3.2, blobA * 0.92, true, false, 10);

  safeText(g, 'Hypothesis Class', blobCx, blobCy + 6, 24, 'anchor', {color: P.lightCyan, a: blobA * 0.92});
  g.tex(`\\textcolor{${P.cyan}}{\\mathcal{H}}`, blobCx, blobCy - 46, 46, 'formula', {a: blobA, glow: 8});

  // True function h* explicitly OUTSIDE H at (785, 190)
  const hStarX = 785;
  const hStarY = 188;
  // Closest point on the upper-right rim of H
  const projX = 626;
  const projY = 278;

  if (tQ1 > 0.005) {
    drawRing(g, hStarX, hStarY, 19, P.gold, {st: 2.8, a: tQ1, glow: 14, main: true});
    drawGlowDot(g, hStarX, hStarY, 7.5, P.gold, {a: tQ1, glow: 14});
    safeText(g, 'True', hStarX, hStarY - 46, 22, 'anchor', {color: P.gold, a: tQ1 * 0.9});
    g.tex(`\\textcolor{${P.gold}}{h^*}`, hStarX + 46, hStarY, 38, 'formula', {a: tQ1, glow: 10});
  }

  // Shortest perpendicular projection segment from h* to H (reveals at ansNo -> misspec -> biasBill)
  const projT = Math.max(tNo * 0.85, tMis);
  if (projT > 0.005) {
    const curX = mix(hStarX, projX, projT);
    const curY = mix(hStarY, projY, projT);
    g.line([hStarX, hStarY, curX, curY], P.gold, 3.4, projT, false, true, false, 12 * Math.max(projT, tBill));
    if (projT > 0.75) {
      const pa = ease((projT - 0.75) / 0.25);
      drawGlowDot(g, projX, projY, 6.2, P.green, {a: pa, glow: 10});
      // Right-angle corner mark along the projection tangent
      const ux = (hStarX - projX) / Math.hypot(hStarX - projX, hStarY - projY);
      const uy = (hStarY - projY) / Math.hypot(hStarX - projX, hStarY - projY);
      const tx = -uy;
      const ty = ux;
      const sz = 14;
      g.path(
        [
          [projX + ux * sz, projY + uy * sz],
          [projX + ux * sz + tx * sz, projY + uy * sz + ty * sz],
          [projX + tx * sz, projY + ty * sz],
        ],
        P.gold,
        2.0,
        pa * 0.9,
      );
      safeText(g, 'Misspecified', 785, 326, 22, 'anchor', {color: P.coral, a: Math.max(pa * 0.7, tMis)});
      g.tex(`\\textcolor{${P.coral}}{h^* \\notin \\mathcal{H}}`, 785, 368, 30, 'formula', {
        a: Math.max(pa * 0.8, tMis),
        glow: 6,
      });
    }
  }
  if (tBill > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\mathrm{Bias}^2}`, (hStarX + projX) * 0.5 - 52, (hStarY + projY) * 0.5 - 24, 30, 'formula', {
      a: tBill,
      write: tBill,
      glow: 12,
    });
  }

  // --- Upper Right: Concrete Misspecification — Straight Line Chasing a Parabola (x: 1030..1810, y: 125..535) ---
  const ax = createAxes2D({
    x0: 1045,
    y0: 525,
    x1: 1800,
    y1: 145,
    xRange: [-2.6, 2.6],
    yRange: [0.5, 3.6],
  });
  const plotA = Math.max(intro * 0.35, tMis);
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [-2, 0, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.1,
    main: true,
  });

  if (plotA > 0.005) {
    drawCurve2D(g, ax, hStar, {
      color: P.gold,
      st: 3.8,
      a: plotA,
      t: Math.max(intro * 0.5, tMis),
      glow: 12 * tMis,
      xMin: -2.45,
      xMax: 2.45,
      main: true,
    });
    drawCurve2D(g, ax, bestLinearH, {
      color: P.cyan,
      st: 3.6,
      a: Math.max(plotA * 0.45, tMis),
      t: tMis,
      glow: 10 * tMis,
      xMin: -2.45,
      xMax: 2.45,
      main: true,
    });
    if (tMis > 0.35) {
      const ga = ease((tMis - 0.35) / 0.55);
      // Vertical bias-gap indicators at 3 x positions where the straight line cannot bend
      for (const gx of [-2.1, 0.0, 2.1]) {
        const sx = ax.px(gx);
        g.line([sx, ax.py(hStar(gx)), sx, ax.py(bestLinearH(gx))], P.coral, 2.8, ga * 0.9, false, false, false, 8);
      }
      g.tex(`\\textcolor{${P.gold}}{h^*}`, ax.px(2.18), ax.py(hStar(2.18)) - 28, 28, 'formula', {a: ga});
      g.tex(`\\textcolor{${P.cyan}}{\\bar{h}}`, ax.px(2.18), ax.py(bestLinearH(2.18)) + 30, 28, 'formula', {a: ga});
    }
  }

  // --- Bottom Strip: Feature Vector x with Unused Coordinates Dimmed (x: 195..1735, y: 650..815) ---
  const stripA = Math.max(tQ2, tIgn);
  if (stripA > 0.005) {
    const vecY = 738;
    const bx0 = 330;
    const bx1 = 1090;
    g.tex(`\\textcolor{${P.white}}{x =}`, 240, vecY, 38, 'formula', {a: stripA});
    drawBracket(g, bx0, vecY - 56, vecY + 56, 'left', {color: P.gloss, a: stripA, hook: 16, main: true});
    drawBracket(g, bx1, vecY - 56, vecY + 56, 'right', {color: P.gloss, a: stripA, hook: 16, main: true});

    const [aAll, aActive] = crossfade(tIgn);
    for (let i = 0; i < 6; i++) {
      const cx = mix(bx0 + 68, bx1 - 68, i / 5);
      const isUsed = i < 2;
      const cellCol = isUsed ? P.gold : P.axis;
      // Smooth crossfade from all-cyan to gold-active / muted-gray-unused
      if (aAll > 0.01) {
        drawRing(g, cx, vecY, 34, P.cyan, {st: 2.2, a: stripA * aAll * 0.85, glow: 6});
        g.tex(`\\textcolor{${P.cyan}}{x_${i + 1}}`, cx, vecY, 30, 'formula', {a: stripA * aAll});
      }
      if (aActive > 0.01) {
        drawRing(g, cx, vecY, 34, cellCol, {
          st: isUsed ? 3.0 : 1.6,
          a: stripA * aActive * (isUsed ? 0.96 : 0.42),
          glow: isUsed ? 12 : 0,
        });
        g.tex(`\\textcolor{${cellCol}}{x_${i + 1}}`, cx, vecY, 30, 'formula', {
          a: stripA * aActive * (isUsed ? 1 : 0.45),
        });
      }
    }
    if (tIgn > 0.15) {
      const ia = ease((tIgn - 0.15) / 0.55);
      g.tex(`\\textcolor{${P.gold}}{h^*(x) = f(x_1, x_2)}`, 1445, vecY - 12, 34, 'formula', {
        a: ia,
        write: ia,
        glow: 8,
      });
    }
    if (tEx > 0.005) {
      g.tex(`\\mathbb{E}[h_S(x)],\\; \\mathrm{Var}(h_S(x)) < \\infty`,
        1445,
        vecY + 46,
        26,
        'formula',
        {color: P.lightCyan, a: tEx * 0.9},
      );
    }
  }
}

// ===========================================================================
// s04 · s14_irreducible_noise_question (2222f + 180f Q#1 HOLD)
// CRITICAL: Keep (960, 831) r=34 100% spotless black velvet! All marks y <= 768!
// Binomial area square (epsilon + (h* - h_S))^2 matching s15 seamlessly.
// ===========================================================================
function s14IrreducibleNoiseQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWhy = on(b, 'whyNoise', 42);
  const tSub = on(b, 'subY', 44);
  const wMse = on(b, 'mseExp', 52);
  const tZero = on(b, 'zeroIndep', 46);
  const tCross = on(b, 'crossQ', 46);
  const tFloor = on(b, 'floorQ', 42);

  // --- Top Formula Stage (y = 84..176) ---
  if (tSub > 0.005) {
    g.tex(`y \\;=\\; \\textcolor{${P.gold}}{h^*(x)} \\;+\\; \\textcolor{${P.coral}}{\\epsilon}`,
      960,
      86,
      32,
      'formula',
      {a: clamp(tSub * 1.4) * mix(1, 0.62, wMse), write: tSub},
    );
  }
  if (wMse > 0.005) {
    g.tex(`\\mathrm{MSE}(x) \\;=\\; \\mathbb{E}_{S,\\epsilon}\\!\\Big[\\big(\\textcolor{${P.coral}}{\\epsilon} \\;+\\; \\textcolor{${P.cyan}}{h^*(x) - h_S(x)}\\big)^2\\Big]`,
      960,
      166,
      44,
      'formula',
      {a: clamp(wMse * 1.6), write: wMse, glow: 10},
    );
  }

  // --- Center Geometric Area Expansion Square (x: 750..1170, y: 268..688, side = 420) ---
  // Exact same geometry handed seamlessly to s15!
  const sqX = 750;
  const sqY = 268;
  const aLen = 152;
  const bLen = 268;
  const sqS = aLen + bLen; // 420
  const sqA = Math.max(intro * 0.72, wMse);

  // Outer perimeter
  g.rect([sqX, sqY, sqS, sqS], P.gloss, 2.2, sqA * 0.65, true);

  // Top-Left tile: epsilon^2 (Coral)
  g.gradRect([sqX, sqY, aLen, aLen], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.6,
    a: sqA * mix(0.68, 0.92, tFloor),
    glow: mix(6, 16, tFloor),
    main: true,
  });
  g.tex(`\\textcolor{${P.white}}{\\epsilon^2}`, sqX + aLen * 0.5, sqY + aLen * 0.5, 34, 'formula', {
    a: sqA,
    glow: 6,
  });

  // Bottom-Right tile: (h*(x) - h_S(x))^2 (Cyan)
  g.gradRect([sqX + aLen, sqY + aLen, bLen, bLen], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.6,
    a: sqA * 0.78,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.white}}{(h^*(x) - h_S(x))^2}`,
    sqX + aLen + bLen * 0.5,
    sqY + aLen + bLen * 0.5,
    28,
    'formula',
    {a: sqA},
  );

  // Top-Right & Bottom-Left mystery cross-term rectangles (Gold dashed)
  const crossA = sqA * mix(0.55, 0.96, tCross);
  const trBox: [number, number, number, number] = [sqX + aLen, sqY, bLen, aLen];
  const blBox: [number, number, number, number] = [sqX, sqY + aLen, aLen, bLen];
  for (const [bx, by, bw, bh] of [trBox, blBox]) {
    g.poly(
      [
        [bx, by],
        [bx + bw, by],
        [bx + bw, by + bh],
        [bx, by + bh],
      ],
      {fill: P.gold, a: crossA * 0.16, fillAlpha: 1, main: false},
    );
    g.rect([bx, by, bw, bh], P.gold, 2.6, crossA, true, true, 12 * tCross);
  }
  g.tex(`\\textcolor{${P.gold}}{\\epsilon\\,(h^* - h_S)}`, sqX + aLen + bLen * 0.5, sqY + aLen * 0.5, 25, 'formula', {
    a: crossA,
    glow: 8 * tCross,
  });
  g.tex(`\\textcolor{${P.gold}}{\\epsilon\\,(h^* - h_S)}`, sqX + aLen * 0.5, sqY + aLen + bLen * 0.5, 22, 'formula', {
    a: crossA,
    glow: 8 * tCross,
  });

  // Clean Top & Left side-length labels (outside the square with >= 22px clearance)
  g.tex(`\\textcolor{${P.coral}}{\\epsilon}`, sqX + aLen * 0.5, sqY - 28, 30, 'formula', {a: sqA});
  g.tex(`\\textcolor{${P.cyan}}{h^*(x) - h_S(x)}`, sqX + aLen + bLen * 0.5, sqY - 28, 28, 'formula', {a: sqA});
  g.tex(`\\textcolor{${P.coral}}{\\epsilon}`, sqX - 28, sqY + aLen * 0.5, 30, 'formula', {a: sqA, align: 'right'});
  g.tex(`\\textcolor{${P.cyan}}{h^* - h_S}`, sqX - 24, sqY + aLen + bLen * 0.5, 26, 'formula', {
    a: sqA,
    align: 'right',
  });

  // --- Left Contextual Panel (x: 150..560, y: 340..620): Noise Floor & Assumptions ---
  const leftX = 345;
  const noisePanelA = Math.max(tWhy * 0.72, tZero);
  if (noisePanelA > 0.005) {
    safeText(g, 'Noise Floor', leftX, 345, 25, 'anchor', {color: P.coral, a: noisePanelA, weight: 700});
    // Minimal clean sensor noise wave silhouette
    const wavePts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const wx = mix(175, 515, u);
      const wy = 415 + Math.sin(u * Math.PI * 10) * 18 * Math.sin(u * Math.PI) + Math.cos(u * Math.PI * 17) * 7;
      wavePts.push([wx, wy]);
    }
    g.path(wavePts, P.coral, 2.6, noisePanelA * 0.85, true, false, 8);
    g.line([175, 415, 515, 415], P.axis, 1.4, noisePanelA * 0.5, false, false, true);
  }
  if (tZero > 0.005) {
    g.tex(`\\mathbb{E}[\\textcolor{${P.coral}}{\\epsilon}] = 0`, leftX, 505, 34, 'formula', {
      a: tZero,
      write: tZero,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.coral}}{\\epsilon} \\;\\perp\\; \\textcolor{${P.cyan}}{S}`, leftX, 580, 36, 'formula', {
      a: tZero,
      glow: 8,
    });
  }

  // --- Right Contextual Panel (x: 1320..1800, y: 340..620): Cross-Term & Floor Inquiry ---
  const rightX = 1560;
  if (tCross > 0.005) {
    safeText(g, 'Cross-Term', rightX, 345, 25, 'anchor', {color: P.gold, a: tCross, weight: 700});
    g.tex(`2\\,\\mathbb{E}\\big[\\textcolor{${P.coral}}{\\epsilon}\\,(\\textcolor{${P.cyan}}{h^* - h_S})\\big] \\;=\\; \\textcolor{${P.gold}}{?}`,
      rightX,
      432,
      32,
      'formula',
      {a: tCross, write: tCross, glow: 10},
    );
  }
  if (tFloor > 0.005) {
    g.tex(`\\mathrm{MSE}(x) \\;\\stackrel{?}{<}\\; \\textcolor{${P.coral}}{\\sigma^2}`,
      rightX,
      555,
      38,
      'formula',
      {a: tFloor, write: tFloor, glow: 12},
    );
  }

  // --- Crisp Question Prompt at y = 744 (>= 50px spotless void above (960, 831) r=34 countdown ring!) ---
  if (tFloor > 0.005) {
    safeText(g, 'Cross-Term = ?   Can MSE Beat Noise?', 960, 744, 30, 'question', {
      color: P.gold,
      a: tFloor,
      weight: 700,
    });
  }
}

// ===========================================================================
// s05 · s15_peeling_off_sigma_squared (2084f)
// Seamless continuation from s14 square: Claim 8.1.1 kills both cross-terms,
// leaving irreducible coral pedestal sigma^2 + E_S[(h* - h_S)^2].
// ===========================================================================
function s15PeelingOffSigmaSquared(g: Stage, b: Clock) {
  const tClaim = on(b, 'claim', 38);
  const tIndep = on(b, 'indepAB', 44);
  const wEqAB = on(b, 'eqAB', 48);
  const tVan = on(b, 'vanish', 64);
  const tSet = on(b, 'setAB', 46);
  const tPeel = on(b, 'peel', 60);
  const tNoBeat = on(b, 'noBeat', 48);

  // --- Top Claim 8.1.1 & Master Formula (strict phaseSwap between Claim 8.1.1 and Peeled MSE) ---
  safeText(g, 'Claim 8.1.1', 960, 76, 25, 'anchor', {color: P.gold, a: Math.max(b.intro(0.4) * 0.5, tClaim), weight: 700});
  if (tIndep > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{A} \\perp \\textcolor{${P.cyan}}{B},\\quad \\mathbb{E}[\\textcolor{${P.coral}}{A}] = 0`,
      960,
      118,
      28,
      'formula',
      {a: tIndep * mix(1, 0.55, tPeel)},
    );
  }
  const [aClaimEq, aPeelEq] = phaseSwap(tPeel);
  if (wEqAB > 0.005 && aClaimEq > 0.005) {
    g.tex(`\\mathbb{E}\\big[(\\textcolor{${P.coral}}{A} + \\textcolor{${P.cyan}}{B})^2\\big] \\;=\\; \\mathbb{E}[\\textcolor{${P.coral}}{A^2}] \\;+\\; \\mathbb{E}[\\textcolor{${P.cyan}}{B^2}]`,
      960,
      188,
      46,
      'formula',
      {a: clamp(wEqAB * 1.6) * aClaimEq, write: wEqAB, glow: 10},
    );
  }
  if (aPeelEq > 0.005) {
    g.tex(`\\mathrm{MSE}(x) \\;=\\; \\textcolor{${P.coral}}{\\sigma^2} \\;+\\; \\mathbb{E}_S\\!\\left[\\,(\\textcolor{${P.cyan}}{h^*(x) - h_S(x)})^2\\,\\right]`,
      960,
      188,
      46,
      'formula',
      {a: aPeelEq, write: aPeelEq, glow: 12},
    );
  }

  // --- Center Geometric Area Square (exact s14 coordinates -> smooth peeling separation!) ---
  const sqX = 750;
  const sqY = 268;
  const aLen = 152;
  const bLen = 268;
  const sqS = aLen + bLen;

  // Outer perimeter fades smoothly as cross-terms vanish and blocks peel apart
  const frameA = 0.65 * (1 - tVan);
  if (frameA > 0.005) {
    g.rect([sqX, sqY, sqS, sqS], P.gloss, 2.0, frameA, false);
  }

  // Cross-term rectangles fade cleanly to 0 at tVan
  const crossRem = 1 - tVan;
  if (crossRem > 0.005) {
    const trBox: [number, number, number, number] = [sqX + aLen, sqY, bLen, aLen];
    const blBox: [number, number, number, number] = [sqX, sqY + aLen, aLen, bLen];
    for (const [bx, by, bw, bh] of [trBox, blBox]) {
      g.poly(
        [
          [bx, by],
          [bx + bw, by],
          [bx + bw, by + bh],
          [bx, by + bh],
        ],
        {fill: P.gold, a: crossRem * 0.16, fillAlpha: 1, main: false},
      );
      g.rect([bx, by, bw, bh], P.gold, 2.4, crossRem * 0.9, false, true);
    }
    g.tex(`\\textcolor{${P.gold}}{\\epsilon\\,(h^* - h_S)}`, sqX + aLen + bLen * 0.5, sqY + aLen * 0.5, 24, 'formula', {
      a: crossRem * 0.9,
    });
    g.tex(`\\textcolor{${P.gold}}{\\epsilon\\,(h^* - h_S)}`, sqX + aLen * 0.5, sqY + aLen + bLen * 0.5, 22, 'formula', {
      a: crossRem * 0.9,
    });
  }

  // Coral Noise Block: peels cleanly from top-left (750, 268, 152x152) -> solid bottom-left foundation pedestal!
  const cX = mix(sqX, 420, tPeel);
  const cY = mix(sqY, 540, tPeel);
  const cW = mix(aLen, 360, tPeel);
  const cH = mix(aLen, 210, tPeel);
  g.gradRect([cX, cY, cW, cH], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 3.0,
    a: 0.9,
    glow: mix(8, 16, tNoBeat),
    main: true,
  });
  const [aEps2, aSig2] = crossfade(tPeel);
  if (aEps2 > 0.01) {
    g.tex(`\\textcolor{${P.white}}{\\epsilon^2}`, cX + cW * 0.5, cY + cH * 0.5, 34, 'formula', {a: aEps2});
  }
  if (aSig2 > 0.01) {
    g.tex(`\\textcolor{${P.white}}{\\sigma^2}`, cX + cW * 0.5, cY + cH * 0.44, 50, 'formula', {a: aSig2, glow: 8});
    safeText(g, 'Irreducible Noise', cX + cW * 0.5, cY + cH * 0.78, 22, 'anchor', {color: P.white, a: aSig2 * 0.92});
  }

  // Cyan Prediction Error Block: peels cleanly from bottom-right (902, 420, 268x268) -> commanding right stage!
  const pX = mix(sqX + aLen, 940, tPeel);
  const pY = mix(sqY + aLen, 420, tPeel);
  const pW = mix(bLen, 540, tPeel);
  const pH = mix(bLen, 330, tPeel);
  g.gradRect([pX, pY, pW, pH], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.8,
    a: 0.84,
    glow: 10,
    main: true,
  });
  const [aRawGap, aExpGap] = crossfade(tPeel);
  if (aRawGap > 0.01) {
    g.tex(`\\textcolor{${P.white}}{(h^*(x) - h_S(x))^2}`, pX + pW * 0.5, pY + pH * 0.5, 28, 'formula', {a: aRawGap});
  }
  if (aExpGap > 0.01) {
    g.tex(`\\mathbb{E}_S\\!\\left[\\,(h^*(x) - h_S(x))^2\\,\\right]`,
      pX + pW * 0.5,
      pY + pH * 0.45,
      36,
      'formula',
      {color: P.white, a: aExpGap, glow: 8},
    );
    safeText(g, 'Depends Only on S', pX + pW * 0.5, pY + pH * 0.74, 22, 'gloss', {color: P.white, a: aExpGap * 0.85});
  }

  // Plus sign cleanly joining the two separated blocks after peeling
  if (tPeel > 0.45) {
    g.tex(`+`, 860, 625, 48, 'formula', {color: P.white, a: ease((tPeel - 0.45) / 0.45)});
  }

  // Left independent-variable geometric linkage (visible early -> fades cleanly to 0 on peel!)
  const leftLinkA = Math.max(b.intro(0.45) * 0.55, tIndep) * (1 - tPeel);
  if (leftLinkA > 0.005) {
    drawRing(g, 260, 355, 34, P.coral, {st: 2.6, a: leftLinkA, glow: 8, main: true});
    g.tex(`\\textcolor{${P.coral}}{A}`, 260, 355, 32, 'formula', {a: leftLinkA});
    g.bezier([298, 355], [460, 330], [580, 335], [sqX - 16, sqY + aLen * 0.5], P.coral, {
      st: 2.4,
      a: leftLinkA * 0.75,
      t: Math.max(0.5, tIndep),
      arrow: true,
      dashed: true,
      main: true,
    });
    drawRing(g, 260, 565, 34, P.cyan, {st: 2.6, a: leftLinkA, glow: 8, main: true});
    g.tex(`\\textcolor{${P.cyan}}{B}`, 260, 565, 32, 'formula', {a: leftLinkA});
    g.bezier([298, 565], [460, 590], [640, 610], [sqX + aLen - 14, sqY + aLen + bLen * 0.5], P.cyan, {
      st: 2.4,
      a: leftLinkA * 0.75,
      t: Math.max(0.5, tIndep),
      arrow: true,
      dashed: true,
      main: true,
    });
  }

  // Left substitution callout (fades cleanly to 0 as peeled pedestal takes over!)
  const subA = tSet * (1 - tPeel);
  if (subA > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{A} = \\textcolor{${P.coral}}{\\epsilon}`, 275, 290, 30, 'formula', {a: subA});
    g.tex(`\\textcolor{${P.cyan}}{B} = \\textcolor{${P.cyan}}{h^*(x) - h_S(x)}`, 275, 462, 26, 'formula', {a: subA});
  }

  // Right algebraic cross-term cancellation (fades cleanly to 0 on peel so right block is 100% spotless!)
  const cancelA = Math.max(tIndep * 0.4, tVan) * (1 - tPeel);
  if (cancelA > 0.005) {
    g.bezier([sqX + sqS + 16, sqY + aLen * 0.5], [1265, 360], [1310, 445], [1365, 465], P.gold, {
      st: 2.4,
      a: cancelA * 0.78,
      t: Math.max(0.4, tVan),
      arrow: true,
      dashed: true,
      main: true,
    });
    g.tex(`2\\,\\mathbb{E}[\\textcolor{${P.coral}}{A}]\\,\\mathbb{E}[\\textcolor{${P.cyan}}{B}] \\;=\\; 0`, 1555, 465, 32, 'formula', {a: cancelA, glow: 8});
    g.line([1385, 488, 1725, 442], P.coral, 3.2, tVan * (1 - tPeel) * 0.9, false, true, false, 8);
  }

  // Hard irreducible floor barrier line across the bottom when noBeat arrives
  if (tNoBeat > 0.005) {
    const floorY = 762;
    const xEnd = mix(340, 1580, tNoBeat);
    g.line([340, floorY, xEnd, floorY], P.coral, 3.6, tNoBeat * 0.95, false, true, false, 14);
    g.tex(`\\mathrm{MSE}(x) \\;\\ge\\; \\textcolor{${P.coral}}{\\sigma^2}`,
      960,
      822,
      36,
      'formula',
      {a: tNoBeat, write: tNoBeat, glow: 10},
    );
  }
}

// ===========================================================================
// s06 · s16_long_run_average_predictor (2304f)
// Commanding 2D plane with 24 semi-transparent cyan ensemble curves h_{S^(k)},
// vertical slice beads at fixed x, and radiant green average predictor h_bar(x).
// ===========================================================================
function s16LongRunAveragePredictor(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tOnly = on(b, 'onlyS', 42);
  const tDef = on(b, 'defHbar', 46);
  const wEq = on(b, 'eqHbar', 48);
  const tEns = on(b, 'ensemble', 110);
  const tAvg = on(b, 'avgAtX', 60);
  const tClar = on(b, 'clarify', 50);

  // --- Commanding Left 2D Plot (x: 120..1225, y: 150..790) ---
  const ax = createAxes2D({
    x0: 130,
    y0: 785,
    x1: 1215,
    y1: 155,
    xRange: [-2.6, 2.6],
    yRange: [0.3, 3.5],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 30, ax.y0, 28, 'formula', {a: intro, align: 'left'});
  g.tex(`\\textcolor{${P.gloss}}{y}`, ax.x0, ax.y1 - 34, 28, 'formula', {a: intro});

  // Subtle dashed golden reference for true h*(x)
  drawCurve2D(g, ax, hStar, {
    color: P.gold,
    st: 2.2,
    a: intro * 0.34,
    t: 1,
    dashed: true,
    xMin: -2.45,
    xMax: 2.45,
    main: false,
  });
  g.tex(`\\textcolor{${P.gold}}{h^*}`, ax.px(-2.22), ax.py(hStar(-2.22)) - 26, 26, 'formula', {a: intro * 0.55});

  // 24 Semi-transparent cyan ensemble curves h_{S^(1)}..h_{S^(24)}
  // First 3 appear softly on intro/onlyS so stage is alive early, then all 24 fan out on ensemble!
  ENSEMBLE_24.forEach((curve, idx) => {
    const earlyA = idx < 3 ? Math.max(intro * 0.55, tOnly * 0.72) : 0;
    const delay = (idx / ENSEMBLE_24.length) * 0.65;
    const ensA = ease((tEns - delay) / 0.35);
    const ca = Math.max(earlyA, ensA);
    if (ca <= 0.005) return;
    drawCurve2D(g, ax, curve.evalAt, {
      color: idx % 3 === 0 ? P.lightCyan : P.cyan,
      st: 1.9,
      a: ca * mix(0.32, 0.22, tAvg),
      t: Math.max(earlyA > 0 ? 1 : 0, ensA),
      glow: 0,
      xMin: -2.45,
      xMax: 2.45,
      main: idx < 6,
    });
  });

  // Vertical fixed test slice at x = TEST_X0 with all 24 vertical prediction beads
  const px0 = ax.px(TEST_X0);
  g.line([px0, ax.y0, px0, ax.y1 + 14], P.gloss, 1.8, Math.max(intro * 0.6, tAvg) * 0.7, false, false, true);
  g.tex(`\\textcolor{${P.gold}}{x}`, px0, ax.y0 + 36, 26, 'formula', {a: intro});

  ENSEMBLE_AT_X0.forEach((yv, idx) => {
    const earlyA = idx < 3 ? Math.max(intro * 0.55, tOnly * 0.72) : 0;
    const delay = (idx / ENSEMBLE_24.length) * 0.65;
    const ensA = ease((tEns - delay) / 0.35);
    const ca = Math.max(earlyA, ensA);
    if (ca <= 0.005) return;
    const py = ax.py(yv);
    g.dot(px0, py, 4.4, P.cyan, ca * 0.76, false, 5);
  });

  // Radiant Bright Green Average Predictor Curve h_bar(x) = E_S[h_S(x)]
  const hBarProg = Math.max(tDef * 0.35, tAvg);
  if (hBarProg > 0.005) {
    drawCurve2D(g, ax, hBarEnsemble, {
      color: P.green,
      st: 4.8,
      a: clamp(hBarProg * 1.4),
      t: hBarProg,
      glow: 16 * hBarProg,
      xMin: -2.45,
      xMax: 2.45,
      main: true,
    });
    const pyBar = ax.py(HBAR_AT_X0);
    if (tAvg > 0.2) {
      const ca = ease((tAvg - 0.2) / 0.55);
      drawRing(g, px0, pyBar, 14, P.green, {st: 3.0, a: ca, glow: 14, main: true});
      drawGlowDot(g, px0, pyBar, 6.2, P.green, {a: ca, glow: 12});
      g.tex(`\\textcolor{${P.green}}{\\bar{h}(x)}`, px0 + 22, pyBar - 26, 30, 'formula', {
        a: ca,
        align: 'left',
        glow: 8,
      });
    }
  }

  // --- Right Mathematical Stage (x: 1300..1835, y: 170..790) ---
  const rx = 1565;
  safeText(g, 'Ensemble', rx, 200, 24, 'anchor', {color: P.lightCyan, a: Math.max(intro * 0.6, tEns)});
  g.tex(`\\textcolor{${P.cyan}}{h_{S^{(1)}},\\; h_{S^{(2)}},\\; \\dots,\\; h_{S^{(24)}}}`, rx, 255, 28, 'formula', {
    a: Math.max(intro * 0.5, tEns),
  });

  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\bar{h}(x)} \\;=\\; \\mathbb{E}_{\\textcolor{${P.cyan}}{S}}\\!\\left[\\,\\textcolor{${P.cyan}}{h_S(x)}\\,\\right]`,
      rx,
      390,
      46,
      'formula',
      {a: clamp(wEq * 1.6), write: wEq, glow: 12},
    );
    safeText(g, 'Average Predictor', rx, 464, 24, 'anchor', {color: P.green, a: wEq * 0.92, weight: 700});
  }

  // Lower clarification mini-visual: vertical marginal density of h_S(x) centered at h_bar(x)
  if (tClar > 0.005) {
    const cy = 648;
    const xBase = 1385;
    g.line([xBase, cy - 95, xBase, cy + 95], P.gloss, 2.0, tClar * 0.85, false, true);
    const bellPts: Point[] = [[xBase, cy - 88]];
    for (let i = 0; i <= 40; i++) {
      const u = mix(-2.6, 2.6, i / 40);
      const bx = xBase + gaussianPdf(u, 0.95) * 145 * tClar;
      const by = cy + u * 34;
      bellPts.push([bx, by]);
    }
    bellPts.push([xBase, cy + 88]);
    g.poly(bellPts, {fill: P.cyan, fill2: P.blue, line: P.lightCyan, st: 2.2, a: tClar * 0.42, fillAlpha: 1, main: true});
    // Green centroid beam
    g.line([xBase - 12, cy, xBase + 165, cy], P.green, 3.2, tClar, false, false, false, 10);
    drawGlowDot(g, xBase, cy, 6.0, P.green, {a: tClar, glow: 10});
    g.tex(`\\textcolor{${P.green}}{\\bar{h}(x)}`, xBase + 185, cy, 28, 'formula', {
      a: tClar,
      align: 'left',
    });
    safeText(g, 'n-Point Draws', 1565, 782, 22, 'gloss', {color: P.gloss, a: tClar * 0.88});
  }
}

// ===========================================================================
// s07 · s17_add_and_subtract_hbar (2342f)
// Left commanding vertical 1D ruler at fixed x splitting (h* - h_S) into
// locked golden constant gap c = h* - h_bar and zero-mean cyan deviation;
// Right clean algebraic expansion & cross-term cancellation.
// ===========================================================================
function s17AddAndSubtractHbar(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wRew = on(b, 'rewrite', 46);
  const wTwo = on(b, 'twoPieces', 52);
  const tConst = on(b, 'constC', 48);
  const tZero = on(b, 'zeroMean', 48);
  const wKill = on(b, 'killCross', 48);

  // --- Left Commanding 1D Vertical Measurement Ruler at Fixed x (x: 130..750, y: 120..825) ---
  const axisX = 360;
  const yTop = 148;
  const yBot = 808;
  g.line([axisX, yBot, axisX, yTop], P.gloss, 2.8, intro * 0.9, true, true);
  safeText(g, 'Value at x', axisX, yTop - 32, 22, 'gloss', {color: P.gloss, a: intro * 0.85});

  // Three luminous ruler points: h*(x) top, h_bar(x) middle, h_S(x) deterministic step-settle!
  const yStar = 228;
  const yBar = 456;
  // Smooth deterministic sample draws of h_S(x) that settle strictly static before f = 1480 (0 shimmer!)
  const s1 = onAt(b, 260, 120);
  const s2 = onAt(b, 640, 130);
  const s3 = onAt(b, 1080, 130);
  const ySample = mix(mix(mix(665, 368, s1), 710, s2), 628, s3);

  // Subtle ghost ticks around yBar showing zero-mean scatter of h_S(x)
  const ghostYs = [332, 376, 412, 498, 538, 582, 650, 702];
  for (const gy of ghostYs) {
    g.line([axisX - 10, gy, axisX + 10, gy], P.cyan, 2.0, Math.max(intro * 0.3, tZero * 0.72), false, false);
  }

  // Point 1: h*(x) (Gold)
  g.line([axisX - 18, yStar, axisX + 18, yStar], P.gold, 3.0, intro, false, true);
  drawGlowDot(g, axisX, yStar, 8.2, P.gold, {a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{h^*(x)}`, axisX - 34, yStar, 34, 'formula', {a: intro, align: 'right', glow: 8});

  // Point 2: h_bar(x) (Green)
  const barA = Math.max(intro * 0.45, wTwo);
  g.line([axisX - 18, yBar, axisX + 18, yBar], P.green, 3.0, barA, false, true);
  drawGlowDot(g, axisX, yBar, 8.2, P.green, {a: barA, glow: 14, main: true});
  g.tex(`\\textcolor{${P.green}}{\\bar{h}(x)}`, axisX - 34, yBar, 34, 'formula', {a: barA, align: 'right', glow: 8});

  // Point 3: h_S(x) (Cyan)
  g.line([axisX - 16, ySample, axisX + 16, ySample], P.cyan, 2.8, intro, false, false);
  drawGlowDot(g, axisX, ySample, 8.2, P.cyan, {a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.cyan}}{h_S(x)}`, axisX - 34, ySample, 34, 'formula', {a: intro, align: 'right', glow: 8});

  // Colored vertical segments along the ruler
  // Whole gap before split -> splits cleanly into Constant Gap (Gold) + Zero-Mean Deviation (Cyan)
  const [aWhole, aSplit] = crossfade(wTwo);
  if (aWhole > 0.01) {
    g.line([axisX + 26, yStar, axisX + 26, ySample], P.white, 3.2, intro * aWhole, false, false, false, 8);
    drawVerticalSpan(g, axisX + 36, yStar, ySample, 'right', P.white, intro * aWhole);
    g.tex(`h^*(x) - h_S(x)`, axisX + 74, (yStar + ySample) * 0.5, 28, 'formula', {
      a: intro * aWhole,
      align: 'left',
    });
  }
  if (aSplit > 0.01) {
    // Upper locked constant gap c = h*(x) - h_bar(x)
    g.line([axisX + 22, yStar, axisX + 22, yBar], P.gold, 4.0, aSplit, false, true, false, mix(8, 16, tConst));
    drawVerticalSpan(g, axisX + 36, yStar, yBar, 'right', P.gold, aSplit, mix(6, 14, tConst));
    safeText(g, 'Constant Gap', axisX + 76, (yStar + yBar) * 0.5 - 22, 23, 'anchor', {
      color: P.gold,
      a: aSplit * Math.max(0.75, tConst),
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.gold}}{c = h^*(x) - \\bar{h}(x)}`, axisX + 76, (yStar + yBar) * 0.5 + 18, 28, 'formula', {
      a: aSplit,
      align: 'left',
      glow: 8 * tConst,
    });

    // Lower zero-mean deviation bar{h}(x) - h_S(x)
    const devTop = Math.min(yBar, ySample);
    const devBot = Math.max(yBar, ySample);
    g.line([axisX + 22, devTop, axisX + 22, devBot], P.cyan, 4.0, aSplit, false, true, false, mix(8, 16, tZero));
    drawVerticalSpan(g, axisX + 36, devTop, devBot, 'right', P.cyan, aSplit, mix(6, 14, tZero));
    safeText(g, 'Zero-Mean Deviation', axisX + 76, (devTop + devBot) * 0.5 - 22, 23, 'anchor', {
      color: P.cyan,
      a: aSplit * Math.max(0.75, tZero),
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\bar{h}(x) - h_S(x)}`, axisX + 76, (devTop + devBot) * 0.5 + 18, 28, 'formula', {
      a: aSplit,
      align: 'left',
      glow: 8 * tZero,
    });
  }

  // --- Right Algebraic & Geometric Segment Decomposition Stage (x: 880..1810, y: 165..780) ---
  const rx = 1345;
  const [aPreRew, aPostTwo] = phaseSwap(wTwo);
  if (wRew > 0.005 && aPreRew > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{h^*(x)} - \\textcolor{${P.cyan}}{h_S(x)}`,
      rx,
      210,
      46,
      'formula',
      {a: clamp(wRew * 1.5) * aPreRew, write: wRew, glow: 8},
    );
  }
  if (aPostTwo > 0.005) {
    g.tex(`h^*(x) - h_S(x) \\;=\\; \\big(\\textcolor{${P.gold}}{h^*(x) - \\bar{h}(x)}\\big) \\;+\\; \\big(\\textcolor{${P.cyan}}{\\bar{h}(x) - h_S(x)}\\big)`,
      rx,
      210,
      35,
      'formula',
      {a: aPostTwo, write: aPostTwo, glow: 10},
    );
  }

  // Horizontal Geometric Split Ribbon (always present from intro -> splits cleanly into Gold c + Cyan deviation!)
  const ribY = 286;
  const ribH = 32;
  const ribX0 = 920;
  const ribX1 = 1770;
  const splitGap = mix(0, 26, wTwo);
  const goldW = 390;
  const cyanX = ribX0 + goldW + splitGap;
  const cyanW = ribX1 - cyanX;
  const ribA = Math.max(intro * 0.65, wRew);
  if (aWhole > 0.01) {
    g.gradRect([ribX0, ribY, ribX1 - ribX0, ribH], P.gold, P.cyan, {
      dir: 'x',
      line: P.white,
      st: 1.8,
      a: ribA * aWhole * 0.78,
      glow: 6,
      main: true,
    });
  }
  if (aSplit > 0.01) {
    g.gradRect([ribX0, ribY, goldW, ribH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: ribA * aSplit * 0.88,
      glow: 10 * Math.max(0.4, tConst),
      main: true,
    });
    g.gradRect([cyanX, ribY, cyanW, ribH], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.0,
      a: ribA * aSplit * 0.88,
      glow: 10 * Math.max(0.4, tZero),
      main: true,
    });
  }

  // Property 1: c is constant with respect to S
  if (tConst > 0.005) {
    g.line([920, 355, 1770, 355], P.axis, 1.4, tConst * 0.48, false, true);
    g.tex(`\\textcolor{${P.gold}}{c = h^*(x) - \\bar{h}(x)}`, 1190, 420, 34, 'formula', {
      a: tConst,
      write: tConst,
      glow: 8,
    });
    safeText(g, 'Constant in S', 1625, 420, 24, 'anchor', {color: P.gold, a: tConst * 0.92, weight: 700});
  }

  // Property 2: h_bar - h_S has exact mean zero
  if (tZero > 0.005) {
    g.line([920, 488, 1770, 488], P.axis, 1.4, tZero * 0.48, false, true);
    g.tex(`\\mathbb{E}_S\\!\\big[\\,\\textcolor{${P.cyan}}{\\bar{h}(x) - h_S(x)}\\,\\big] = 0`, 1190, 554, 34, 'formula', {
      a: tZero,
      write: tZero,
      glow: 8,
    });
    safeText(g, 'Mean Zero', 1625, 554, 24, 'anchor', {color: P.cyan, a: tZero * 0.92, weight: 700});
  }

  // Bottom Cross-Term Vanishing via Claim 8.1.1
  if (wKill > 0.005) {
    g.line([920, 626, 1770, 626], P.axis, 1.4, wKill * 0.48, false, true);
    const crossFade = mix(1, 0.36, ease((wKill - 0.55) / 0.45));
    g.tex(`2\\,\\textcolor{${P.gold}}{c}\\,\\mathbb{E}_S\\!\\big[\\textcolor{${P.cyan}}{\\bar{h}(x) - h_S(x)}\\big] \\;=\\; 0`,
      rx,
      708,
      38,
      'formula',
      {a: clamp(wKill * 1.5) * crossFade, write: wKill, glow: 8 * crossFade},
    );
    const strikeT = ease((wKill - 0.42) / 0.52);
    if (strikeT > 0.005) {
      g.line([1010, 734, mix(1010, 1680, strikeT), mix(734, 682, strikeT)], P.coral, 3.4, strikeT * 0.92, false, true, false, 10);
    }
  }
}

// ===========================================================================
// s08 · s18_three_term_identity (2361f)
// Full-screen Milestone Formula (Notes Eq. 8.7) + 3 Frameless Linked Geometric
// Micro-Stages (Noise Bell | Parabola-Line Bias^2 | Ensemble Variance Fan) +
// Right-Side Live Stacked Total MSE Bar!
// ===========================================================================
function s18ThreeTermIdentity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq87 = on(b, 'eq87', 38);
  const wId = on(b, 'identity', 54);
  const tMatch = on(b, 'matchOne', 44);
  const tNoise = on(b, 'noiseTerm', 48);
  const tBias = on(b, 'biasTerm', 48);
  const tPara = on(b, 'parabola', 54);
  const tVar = on(b, 'varTerm', 54);

  // --- Top Monumental Equation 8.7 ---
  safeText(g, 'Equation 8.7', 960, 76, 24, 'anchor', {color: P.gold, a: Math.max(intro * 0.5, tEq87), weight: 700});
  if (wId > 0.005) {
    g.tex(`\\mathrm{MSE}(x) \\;=\\; \\textcolor{${P.coral}}{\\sigma^2} \\;+\\; \\textcolor{${P.gold}}{\\big(h^*(x) - \\bar{h}(x)\\big)^2} \\;+\\; \\textcolor{${P.cyan}}{\\mathrm{Var}_S\\big(h_S(x)\\big)}`,
      960,
      152,
      48,
      'formula',
      {a: clamp(wId * 1.6), write: wId, glow: 12},
    );
  }

  // Three aligned color-linked term labels directly beneath the three terms
  const termA = Math.max(wId * 0.72, tMatch);
  if (termA > 0.005) {
    safeText(g, 'Noise', 704, 224, 24, 'anchor', {color: P.coral, a: termA * mix(0.75, 1, tNoise), weight: 700});
    g.tex(`\\textcolor{${P.gold}}{\\mathrm{Bias}^2}`, 990, 224, 28, 'formula', {a: termA * mix(0.75, 1, tBias)});
    safeText(g, 'Variance', 1365, 224, 24, 'anchor', {color: P.cyan, a: termA * mix(0.75, 1, tVar), weight: 700});
  }

  // --- Three Frameless Linked Micro-Stages (y = 325..725) ---
  const baseA = Math.max(intro * 0.35, tMatch);
  const stageTop = 325;
  const stageBot = 725;

  // 1) Left Micro-Stage: Coral Gaussian Noise Bell (x: 105..510)
  const noiseFocus = mix(0.62, 1, tNoise);
  const nAx = createAxes2D({
    x0: 115,
    y0: stageBot,
    x1: 500,
    y1: stageTop,
    xRange: [-3, 3],
    yRange: [0, 1.2],
  });
  g.line([nAx.x0, nAx.y0, nAx.x1 + 10, nAx.y0], P.gloss, 2.0, baseA * noiseFocus, true, true);
  const bellPts: Point[] = [[nAx.px(-2.9), nAx.y0]];
  for (let i = 0; i <= 48; i++) {
    const z = mix(-2.9, 2.9, i / 48);
    bellPts.push([nAx.px(z), nAx.py(gaussianPdf(z, 0.92))]);
  }
  bellPts.push([nAx.px(2.9), nAx.y0]);
  g.poly(bellPts, {fill: P.coral, fill2: P.orange, a: baseA * noiseFocus * 0.36, fillAlpha: 1, main: true});
  drawCurve2D(g, nAx, z => gaussianPdf(z, 0.92), {
    color: P.coral,
    st: 3.4,
    a: baseA * noiseFocus,
    t: 1,
    glow: 12 * tNoise,
    xMin: -2.9,
    xMax: 2.9,
    main: true,
  });
  // +- sigma span
  const sigY = nAx.py(gaussianPdf(0.92, 0.92));
  g.line([nAx.px(-0.92), sigY, nAx.px(0.92), sigY], P.white, 2.2, baseA * noiseFocus * 0.85);
  safeText(g, 'Noise', 308, 768, 24, 'anchor', {color: P.coral, a: baseA * noiseFocus, weight: 700});
  g.tex(`\\textcolor{${P.coral}}{\\sigma^2}`, 308, 812, 30, 'formula', {a: baseA * noiseFocus, glow: 6 * tNoise});

  // 2) Center Micro-Stage: Gold Parabola h*(x) vs Green Line h_bar(x) Bias^2 Gap (x: 580..995)
  const biasFocus = mix(0.62, 1, Math.max(tBias, tPara));
  const bAx = createAxes2D({
    x0: 590,
    y0: stageBot,
    x1: 985,
    y1: stageTop,
    xRange: [-2.5, 2.5],
    yRange: [0.5, 3.5],
  });
  drawAxes2D(g, bAx, {a: baseA * biasFocus, gridAlpha: 0.08, main: true});
  drawCurve2D(g, bAx, hStar, {
    color: P.gold,
    st: 3.4,
    a: baseA * biasFocus,
    t: 1,
    glow: 12 * Math.max(tBias, tPara),
    xMin: -2.35,
    xMax: 2.35,
    main: true,
  });
  drawCurve2D(g, bAx, bestLinearH, {
    color: P.green,
    st: 3.2,
    a: baseA * biasFocus,
    t: 1,
    glow: 8 * Math.max(tBias, tPara),
    xMin: -2.35,
    xMax: 2.35,
    main: true,
  });
  // Highlight vertical squared bias gap at the parabola vertex x = 0.0 (unmistakable bend gap!)
  const bx0 = bAx.px(0.0);
  g.line([bx0, bAx.py(hStar(0.0)), bx0, bAx.py(bestLinearH(0.0))], P.gold, 4.0, baseA * biasFocus, false, false, false, 14 * tBias);
  drawGlowDot(g, bx0, bAx.py(hStar(0.0)), 6.0, P.gold, {a: baseA * biasFocus, glow: 10});
  drawGlowDot(g, bx0, bAx.py(bestLinearH(0.0)), 6.0, P.green, {a: baseA * biasFocus, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\mathrm{Bias}^2}`, 788, 768, 28, 'formula', {a: baseA * biasFocus, glow: 8 * tBias});
  if (tPara > 0.005) {
    g.tex(`ax^2 + bx + c`, 788, 814, 24, 'formula', {color: P.gloss, a: tPara * 0.9});
  }

  // 3) Right-Center Micro-Stage: Cyan 12-Curve Variance Fan around Green h_bar (x: 1065..1480)
  const varFocus = mix(0.62, 1, tVar);
  const vAx = createAxes2D({
    x0: 1075,
    y0: stageBot,
    x1: 1470,
    y1: stageTop,
    xRange: [-2.5, 2.5],
    yRange: [0.5, 3.5],
  });
  drawAxes2D(g, vAx, {a: baseA * varFocus, gridAlpha: 0.08, main: true});
  for (let k = 0; k < 12; k++) {
    drawCurve2D(g, vAx, ENSEMBLE_24[k].evalAt, {
      color: k % 2 === 0 ? P.cyan : P.lightCyan,
      st: 1.8,
      a: baseA * varFocus * 0.34,
      t: 1,
      xMin: -2.35,
      xMax: 2.35,
      main: k < 4,
    });
  }
  drawCurve2D(g, vAx, hBarEnsemble, {
    color: P.green,
    st: 3.4,
    a: baseA * varFocus,
    t: 1,
    glow: 10 * tVar,
    xMin: -2.35,
    xMax: 2.35,
    main: true,
  });
  const vx0 = vAx.px(1.55);
  g.line([vx0, vAx.py(1.15), vx0, vAx.py(2.65)], P.cyan, 3.2, baseA * varFocus * 0.9, false, false, true, 10 * tVar);
  safeText(g, 'Variance', 1272, 768, 24, 'anchor', {color: P.cyan, a: baseA * varFocus, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{\\mathrm{Var}_S(h_S)}`, 1272, 812, 26, 'formula', {a: baseA * varFocus, glow: 6 * tVar});

  // --- Far-Right Live Stacked Total MSE Bar (x: 1605..1755, y: 345..720) ---
  const barX = 1605;
  const barW = 130;
  const hNoise = 92 * Math.max(baseA * 0.45, tNoise);
  const hBias = 118 * Math.max(baseA * 0.45, tBias);
  const hVar = 142 * Math.max(baseA * 0.45, tVar);

  g.line([barX - 18, stageBot, barX + barW + 18, stageBot], P.gloss, 2.2, baseA * 0.9, false, true);
  // Bottom: Coral sigma^2
  if (hNoise > 2) {
    g.gradRect([barX, stageBot - hNoise, barW, hNoise], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.0,
      a: 0.88,
      glow: 10 * tNoise,
      main: true,
    });
  }
  // Middle: Gold Bias^2
  if (hBias > 2) {
    g.gradRect([barX, stageBot - hNoise - hBias, barW, hBias], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 2.0,
      a: 0.86,
      glow: 10 * tBias,
      main: true,
    });
  }
  // Top: Cyan Variance
  if (hVar > 2) {
    g.gradRect([barX, stageBot - hNoise - hBias - hVar, barW, hVar], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 2.0,
      a: 0.86,
      glow: 10 * tVar,
      main: true,
    });
  }
  const totalH = hNoise + hBias + hVar;
  if (totalH > 20) {
    drawVerticalSpan(g, barX + barW + 14, stageBot - totalH, stageBot, 'right', P.white, baseA * 0.9, 6);
    safeText(g, 'MSE', barX + barW + 66, stageBot - totalH * 0.5, 24, 'anchor', {
      color: P.white,
      a: baseA,
      weight: 700,
    });
  }
  safeText(g, 'Total Error', barX + barW * 0.5, 768, 22, 'gloss', {color: P.white, a: baseA * 0.9});
}

// ===========================================================================
// s09 · s19_changing_procedure_changes_hbar (2330f)
// Commanding cinema3d.ts 3D Error-Space Bowl (Bias x Variance -> Total MSE):
// High-variance unregularized OLS perched high on the variance cliff slides
// smoothly down into a much lower Total MSE valley via the regularization bargain!
// ===========================================================================
function s19ChangingProcedureChangesHbar(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tOpt = on(b, 'qOpt', 48);
  const tProc = on(b, 'procDet', 48);
  const tNew = on(b, 'newProc', 62);
  const tReg = on(b, 'qReg', 50);
  const tBarg = on(b, 'bargain', 96);

  // Smooth one-way orbit that locks 100% static strictly before f = 2120 (ZERO static shimmer!)
  const orbitProg = ease(clamp((b.frame - 220) / 1780));
  const cam = makeCam3D({
    yaw: mix(-0.76, -0.52, orbitProg),
    pitch: mix(0.46, 0.36, orbitProg),
    dist: 5.8,
    cx: 650,
    cy: 495,
    scale: 1120,
    target: [0.85, 0.9, 0.85],
    lightDir: [0.44, -0.52, 0.72],
  });

  // Base grid & 3D axes
  drawGrid3D(g, cam, {
    xRange: [0, 1.8],
    yRange: [0, 1.9],
    z: 0,
    stepX: 0.36,
    stepY: 0.38,
    color: P.blue,
    borderColor: P.lightCyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [0, 1.85],
    yRange: [0, 1.95],
    zRange: [0, 2.25],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.9,
    st: 2.2,
    main: true,
  });

  // Painter-sorted 3D surfaces: coral sigma^2 noise floor + cyan-to-gold Total MSE surface!
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, v): Vec3 => [u, v, S19_SIGMA2],
      uRange: [0, 1.8],
      vRange: [0, 1.9],
      opts: {
        nu: 8,
        nv: 8,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.55,
        a: intro * 0.22,
        shadeStrength: 0.25,
        main: false,
      },
    },
    {
      fn: (u, v): Vec3 => [u, v, s19MseSurface(u, v)],
      uRange: [0, 1.8],
      vRange: [0, 1.9],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.7,
        a: intro * 0.46,
        shadeStrength: 0.5,
        zClip: [0, 2.4],
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Projected 3D axis endpoint labels
  const pBiasEnd = cam.project([2.02, 0, 0]);
  const pVarEnd = cam.project([0, 2.12, 0]);
  const pMseEnd = cam.project([0, 0, 2.52]);
  if (pBiasEnd.visible) {
    safeText(g, 'Bias', pBiasEnd.x + 18, pBiasEnd.y + 8, 25, 'anchor', {color: P.gold, a: intro * 0.92, weight: 700});
  }
  if (pVarEnd.visible) {
    safeText(g, 'Variance', pVarEnd.x - 44, pVarEnd.y + 16, 25, 'anchor', {color: P.cyan, a: intro * 0.92, weight: 700});
  }
  if (pMseEnd.visible) {
    safeText(g, 'Total MSE', pMseEnd.x, pMseEnd.y - 26, 25, 'anchor', {color: P.white, a: intro * 0.92, weight: 700});
  }

  // Starting Unregularized Estimator (high variance cliff)
  const pStart3 = s19RegPath(0);
  const pStart2 = cam.project(pStart3);
  const pStartBase = cam.project([pStart3[0], pStart3[1], 0]);
  const startA = Math.max(intro * 0.5, tOpt);
  if (startA > 0.005 && pStart2.visible && pStartBase.visible) {
    g.line([pStartBase.x, pStartBase.y, pStart2.x, pStart2.y], P.coral, 2.4, startA * 0.78, false, false, true);
    drawRing(g, pStart2.x, pStart2.y, 14, P.coral, {st: 2.8, a: startA, glow: 12, main: true});
    drawGlowDot(g, pStart2.x, pStart2.y, 6.8, P.coral, {a: startA, glow: 12});
    g.tex(`\\textcolor{${P.coral}}{\\bar{h}_0}`, pStart2.x - 24, pStart2.y - 26, 28, 'formula', {
      a: Math.max(tProc, startA * 0.8),
      align: 'right',
    });
  }

  // Alternative procedure marker appearing at newProc
  if (tNew > 0.005) {
    const pAlt3: Vec3 = [1.28, 0.56, s19MseSurface(1.28, 0.56)];
    const pAlt2 = cam.project(pAlt3);
    const pAltBase = cam.project([pAlt3[0], pAlt3[1], 0]);
    const altA = tNew * mix(1, 0.42, tBarg);
    if (pAlt2.visible && pAltBase.visible) {
      g.line([pAltBase.x, pAltBase.y, pAlt2.x, pAlt2.y], P.purple, 2.0, altA * 0.65, false, false, true);
      drawGlowDot(g, pAlt2.x, pAlt2.y, 6.5, P.purple, {a: altA, glow: 10});
      g.tex(`\\textcolor{${P.purple}}{\\bar{h}_{\\mathrm{alt}}}`, pAlt2.x + 22, pAlt2.y - 16, 26, 'formula', {
        a: altA,
        align: 'left',
      });
    }
  }

  // Radiant Golden Regularization Descent Trajectory gliding down the 3D MSE bowl at bargain!
  const pathProg = Math.max(tReg * 0.25, tBarg);
  if (pathProg > 0.005) {
    const trajPts: Vec3[] = [];
    const basePts: Vec3[] = [];
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * pathProg;
      const p = s19RegPath(u);
      trajPts.push(p);
      basePts.push([p[0], p[1], 0]);
    }
    // Shadow trace on the (Bias, Variance) floor
    drawCurve3D(g, cam, basePts, P.gold, {st: 2.0, a: pathProg * 0.45, dashed: true});
    // Luminous 3D curve gliding down the bowl
    drawCurve3D(g, cam, trajPts, P.gold, {st: 4.4, a: clamp(pathProg * 1.4), glow: 16, main: true});

    // Moving regularized estimator bead -> settles at optimal valley!
    const pCur3 = s19RegPath(pathProg);
    const pCur2 = cam.project(pCur3);
    const pCurBase = cam.project([pCur3[0], pCur3[1], 0]);
    if (pCur2.visible && pCurBase.visible) {
      g.line([pCurBase.x, pCurBase.y, pCur2.x, pCur2.y], P.green, 2.8, pathProg * 0.9, false, false, false, 8);
      drawRing(g, pCur2.x, pCur2.y, 15, P.green, {st: 3.0, a: pathProg, glow: 16, main: true});
      drawGlowDot(g, pCur2.x, pCur2.y, 7.2, P.green, {a: pathProg, glow: 14});
      if (tBarg > 0.55) {
        g.tex(`\\textcolor{${P.green}}{\\bar{h}_{\\lambda}}`, pCur2.x + 24, pCur2.y - 20, 30, 'formula', {
          a: ease((tBarg - 0.55) / 0.4),
          align: 'left',
          glow: 8,
        });
      }
    }
  }

  // --- Right Tradeoff Balance Panel (x: 1320..1835, y: 155..780) ---
  const rx = 1575;
  g.tex(`\\mathrm{MSE} = \\textcolor{${P.coral}}{\\sigma^2} + \\textcolor{${P.gold}}{\\mathrm{Bias}^2} + \\textcolor{${P.cyan}}{\\mathrm{Var}}`,
    rx,
    170,
    34,
    'formula',
    {a: intro * 0.95, glow: 6},
  );

  // Clean horizontal comparison bars animating smoothly during the regularization bargain
  const bx = 1355;
  const maxBarW = 440;
  const barA = Math.max(tProc * 0.55, tReg);
  if (barA > 0.005) {
    // Bar 1: Bias^2 (small increase)
    const biasW = mix(52, 138, tBarg);
    safeText(g, 'Bias Tradeoff', bx, 290, 23, 'anchor', {color: P.gold, a: barA, align: 'left', weight: 700});
    g.gradRect([bx, 314, biasW, 38], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: barA * 0.88,
      glow: 8 * tBarg,
      main: true,
    });
    if (tBarg > 0.3) {
      g.tex(`\\textcolor{${P.gold}}{+\\Delta}`, bx + biasW + 18, 333, 26, 'formula', {
        a: ease((tBarg - 0.3) / 0.5),
        align: 'left',
      });
    }

    // Bar 2: Variance (massive drop!)
    const varW = mix(390, 96, tBarg);
    safeText(g, 'Variance Drop', bx, 430, 23, 'anchor', {color: P.cyan, a: barA, align: 'left', weight: 700});
    // Ghost outline of original high variance
    g.rect([bx, 454, 390, 38], P.cyan, 1.6, barA * tBarg * 0.42, false, true);
    g.gradRect([bx, 454, varW, 38], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.8,
      a: barA * 0.9,
      glow: 10 * tBarg,
      main: true,
    });
    if (tBarg > 0.3) {
      g.tex(`\\textcolor{${P.cyan}}{-\\!\\Delta\\!\\Delta}`, bx + 390 + 16, 473, 26, 'formula', {
        a: ease((tBarg - 0.3) / 0.5),
        align: 'left',
      });
    }

    // Bar 3: Total MSE (sharp net drop toward sigma^2 floor!)
    const mseW = mix(maxBarW, 224, tBarg);
    safeText(g, 'Total MSE', bx, 575, 23, 'anchor', {color: P.white, a: barA, align: 'left', weight: 700});
    g.rect([bx, 599, maxBarW, 42], P.gloss, 1.6, barA * tBarg * 0.38, false, true);
    g.gradRect([bx, 599, mseW, 42], P.green, P.cyan, {
      dir: 'x',
      line: P.white,
      st: 2.0,
      a: barA * 0.92,
      glow: 12 * tBarg,
      main: true,
    });
    // Irreducible sigma^2 floor marker inside Total MSE bar
    const floorX = bx + 68;
    g.line([floorX, 590, floorX, 650], P.coral, 2.8, barA * 0.95, false, false, false, 6);
    g.tex(`\\textcolor{${P.coral}}{\\sigma^2}`, floorX, 678, 24, 'formula', {a: barA * 0.9});
  }

  // Crisp net inequality summary at bottom right
  if (tBarg > 0.45) {
    const ba = ease((tBarg - 0.45) / 0.5);
    g.tex(`\\textcolor{${P.gold}}{\\Delta\\mathrm{Bias}^2} \\;\\ll\\; \\textcolor{${P.cyan}}{|\\Delta\\mathrm{Var}|}`,
      rx,
      768,
      36,
      'formula',
      {a: ba, write: ba, glow: 12},
    );
  }
}

// ===========================================================================
// s10 · s20_dev_set_and_bridge_to_regularization (2621f)
// Horizontal 3-way pure gradient Data Partition (Train | Dev Set | Locked Test)
// with Train <-> Dev evaluation loops + lower Regularization lambda >= 0 slider
// stabilizing a wild curve and bridging into Act 3 Ridge Regression!
// ===========================================================================
function s20DevSetAndBridgeToRegularization(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tUnobs = on(b, 'unobs', 44);
  const tTwo = on(b, 'twoWeap', 42);
  const tNoTouch = on(b, 'noTouch', 48);
  const tDev = on(b, 'devCarve', 56);
  const tTune = on(b, 'tune', 54);
  const tReg = on(b, 'regWeap', 56);
  const tLam = on(b, 'lambdaSlide', 78);

  // --- Top Context: Unobservable h*, h_bar -> Empirical Weapons ---
  if (tUnobs > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{h^*(x)},\\; \\textcolor{${P.green}}{\\bar{h}(x)} \\;\\text{unknown}`,
      960,
      78,
      32,
      'formula',
      {a: tUnobs * mix(0.92, 0.45, tDev)},
    );
  }

  // --- Upper-Middle Commanding 3-Way Horizontal Data Partition Ribbon (x: 130..1790, y: 220..332) ---
  const barY = 228;
  const barH = 104;
  const trainX = 130;
  const devGap = mix(0, 22, tDev);
  const testGap = mix(12, 34, Math.max(tNoTouch, tDev));
  const trainW = mix(1280, 930, tDev);
  const devX = trainX + trainW + devGap;
  const devW = mix(0, 326, tDev);
  const testX = 1466;
  const testW = 324;

  // 1) Train Segment (Cyan -> Blue)
  g.gradRect([trainX, barY, trainW, barH], P.cyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.4,
    a: Math.max(intro * 0.78, tTwo) * 0.86,
    glow: 8,
    main: true,
  });
  safeText(g, 'Train', trainX + trainW * 0.5, barY + barH * 0.5, 28, 'anchor', {
    color: P.white,
    a: intro,
    weight: 700,
  });
  safeText(g, '60%', trainX + trainW * 0.5, barY + barH + 28, 21, 'number', {
    color: P.lightCyan,
    a: tDev * 0.85,
  });

  // 2) Carved-Out Dev Set Segment (Green)
  if (tDev > 0.01) {
    g.gradRect([devX, barY, devW, barH], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.6,
      a: tDev * 0.9,
      glow: 12 * Math.max(tDev, tTune),
      main: true,
    });
    if (devW > 95) {
      safeText(g, 'Dev Set', devX + devW * 0.5, barY + barH * 0.5, 27, 'anchor', {
        color: P.white,
        a: ease((tDev - 0.25) / 0.65),
        weight: 700,
      });
      safeText(g, '20%', devX + devW * 0.5, barY + barH + 28, 21, 'number', {
        color: P.green,
        a: ease((tDev - 0.35) / 0.55) * 0.9,
      });
    }
  }

  // 3) Locked Final Test Segment (Gold -> Orange + Vector Shield & Padlock)
  const lockA = Math.max(intro * 0.68, tNoTouch);
  g.gradRect([testX, barY, testW, barH], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.6,
    a: lockA * 0.84,
    glow: 10 * tNoTouch,
    main: true,
  });
  safeText(g, 'Locked Test', testX + testW * 0.5 - 24, barY + barH * 0.5, 25, 'anchor', {
    color: P.bg,
    a: lockA,
    weight: 700,
  });
  drawPadlock(g, testX + testW - 42, barY + barH * 0.52, 22, P.gold, lockA);
  safeText(g, '20%', testX + testW * 0.5, barY + barH + 28, 21, 'number', {
    color: P.gold,
    a: tDev * 0.85,
  });

  // Protective vertical gold firewall between Dev and Locked Test
  const wallX = testX - testGap * 0.5;
  g.line([wallX, barY - 38, wallX, barY + barH + 42], P.gold, 3.6, Math.max(tNoTouch, tDev) * 0.92, false, true, true, 12);

  // Train <-> Dev Evaluation Probe Arcs (strictly avoiding Locked Test!)
  if (tTune > 0.005) {
    const trainMid = trainX + trainW * 0.56;
    const devMid = devX + devW * 0.5;
    // Upper forward arc: Train -> Dev
    g.bezier(
      [trainMid, barY - 12],
      [trainMid + 140, barY - 82],
      [devMid - 140, barY - 82],
      [devMid, barY - 12],
      P.green,
      {st: 3.4, a: tTune * 0.92, t: tTune, arrow: true, glow: 12, main: true},
    );
    // Lower feedback arc: Dev -> Train (model tuning loop)
    g.bezier(
      [devMid - 30, barY + barH + 14],
      [devMid - 140, barY + barH + 78],
      [trainMid + 140, barY + barH + 78],
      [trainMid + 30, barY + barH + 14],
      P.lightCyan,
      {st: 2.8, a: tTune * 0.85, t: tTune, arrow: true, dashed: true, glow: 8},
    );
    safeText(g, 'Tune Models', (trainMid + devMid) * 0.5, barY - 96, 22, 'anchor', {
      color: P.green,
      a: ease((tTune - 0.25) / 0.55),
    });
  }

  // --- Lower Regularization Bridge Stage (y: 445..835) ---
  const regStageA = Math.max(tTune * 0.28, tReg);
  if (regStageA > 0.005) {
    // Left: Minimalist 2D curve stabilizing as lambda slides from 0 -> lambda*
    const ax = createAxes2D({
      x0: 160,
      y0: 812,
      x1: 990,
      y1: 470,
      xRange: [-2.5, 2.5],
      yRange: [0.5, 3.4],
    });
    drawAxes2D(g, ax, {a: regStageA, xTicks: [-2, 0, 2], yTicks: [1, 2, 3], gridAlpha: 0.08, main: true});

    for (const [dx, dy] of S20_DATA_PTS) {
      drawGlowDot(g, ax.px(dx), ax.py(dy), 5.6, P.lightCyan, {a: regStageA * 0.88, glow: 8});
    }

    // Morph smoothly from wild high-variance curve (lambda = 0) -> calm regularized curve (lambda*)
    const [aWig, aCalm] = crossfade(tLam);
    const curCurve = (x: number) => mix(s20WigglyCurve(x), s20RegularizedCurve(x), tLam);
    if (aWig > 0.01) {
      drawCurve2D(g, ax, curCurve, {
        color: P.coral,
        st: 3.8,
        a: regStageA * aWig,
        t: regStageA,
        glow: 12 * aWig,
        xMin: -2.35,
        xMax: 2.35,
        main: true,
      });
    }
    if (aCalm > 0.01) {
      drawCurve2D(g, ax, curCurve, {
        color: P.gold,
        st: 4.2,
        a: regStageA * aCalm,
        t: 1,
        glow: 14 * aCalm,
        xMin: -2.35,
        xMax: 2.35,
        main: true,
      });
    }

    // Right: Geometric Regularization Slider (lambda >= 0) + Bridge Ridge Objective
    const slX0 = 1130;
    const slX1 = 1750;
    const slY = 562;
    const thumbX = mix(slX0 + 36, slX0 + 425, tLam);

    safeText(g, 'Regularization', (slX0 + slX1) * 0.5, slY - 68, 25, 'anchor', {
      color: P.gold,
      a: regStageA,
      weight: 700,
    });
    // Slider track
    g.line([slX0, slY, slX1, slY], P.axis, 4.0, regStageA * 0.85, false, true);
    g.line([slX0, slY, thumbX, slY], P.gold, 5.2, regStageA, false, true, false, 12 * tLam);
    drawRing(g, thumbX, slY, 18, P.gold, {st: 3.4, a: regStageA, glow: 16, main: true});
    drawGlowDot(g, thumbX, slY, 7.5, P.white, {a: regStageA, glow: 10});

    g.tex(`\\lambda = 0`, slX0, slY + 42, 24, 'formula', {color: P.coral, a: regStageA * 0.9, align: 'left'});
    g.tex(`\\textcolor{${P.gold}}{\\lambda \\ge 0}`, thumbX, slY - 34, 28, 'formula', {a: regStageA, glow: 8});
    g.tex(`\\lambda \\to \\infty`, slX1, slY + 42, 24, 'formula', {color: P.gloss, a: regStageA * 0.8, align: 'right'});

    // Bridge Equation into Act 3 (Ridge Regression objective)
    if (tLam > 0.005) {
      g.tex(`\\min_{\\theta}\\; \\frac{1}{2}\\|X\\theta - y\\|_2^2 \\;+\\; \\textcolor{${P.gold}}{\\frac{\\lambda}{2}\\|\\theta\\|_2^2}`,
        (slX0 + slX1) * 0.5,
        742,
        40,
        'formula',
        {a: clamp(tLam * 1.6), write: tLam, glow: 12},
      );
    }
  }
}

const scenes: Record<string, Draw> = {
  s11_thought_experiment_protocol: s11ThoughtExperimentProtocol,
  s12_two_independent_randomness_sources: s12TwoIndependentRandomnessSources,
  s13_no_realizability_assumption_needed: s13NoRealizabilityAssumptionNeeded,
  s14_irreducible_noise_question: s14IrreducibleNoiseQuestion,
  s15_peeling_off_sigma_squared: s15PeelingOffSigmaSquared,
  s16_long_run_average_predictor: s16LongRunAveragePredictor,
  s17_add_and_subtract_hbar: s17AddAndSubtractHbar,
  s18_three_term_identity: s18ThreeTermIdentity,
  s19_changing_procedure_changes_hbar: s19ChangingProcedureChangesHbar,
  s20_dev_set_and_bridge_to_regularization: s20DevSetAndBridgeToRegularization,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
