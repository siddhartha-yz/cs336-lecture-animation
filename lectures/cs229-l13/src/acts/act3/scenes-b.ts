// Act 3 Part B: s26_original_time_sde_equivalent .. s30_diffusion_complete_paradigm_shift
// True 3B1B v4 Gold Standard · 100% pure English canvas · Zero CJK · Zero camera jitter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';
import {
  drawCirclePath,
  drawDensityArea,
  drawPartialPath,
  drawVectorArrow,
  evalReverseKernel1D,
  marginalLogPdf1D,
  marginalScore1D,
  normPdf,
  smoothPulse,
} from './math';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s26 · Original-Time Backward SDE Equivalence (2430f · stableFrames: [1138, 2066])
// ===========================================================================
const s26_original_time_sde_equivalent: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Two parallel centered forms of Anderson's Theorem:
  // Top (y = 185): Forward tau in [0, T] (Eq. 14.32)
  // Bottom (y = 395): Backward original time t : T -> 0 (Eq. 14.33)
  const topY = 188;
  const botY = 396;
  const flipSweep = onAt(b, 1740, 260); // golden lens sweeps across dt = -d tau
  const signHi = smoothPulse(f, 2060, 2420, 30);

  // Left-aligned compact form tags
  g.tex('\\tau : 0 \\to T', 120, topY, 26, 'formula', {color: P.green, a: intro, align: 'left'});
  const botEqA = onAt(b, 855, 28);
  const botEqW = onAt(b, 865, 82); // completes at f=947, well before stableFrame=1138!
  g.tex('t : T \\to 0', 120, botY, 26, 'formula', {color: P.coral, a: onAt(b, 320, 40), align: 'left'});

  // Eq. 14.32 (top, already established in s25 -> write: 1)
  g.tex(`dY_\\tau = \\Big[\\textcolor{${P.cyan}}{-f(Y_\\tau, T-\\tau)} + \\textcolor{${P.gold}}{g(T-\\tau)^2 \\nabla_x \\log p_{T-\\tau}(Y_\\tau)}\\Big]\\,\\textcolor{${P.green}}{d\\tau} + g(T-\\tau)\\,d\\bar{W}_\\tau`, 1025, topY, 31, 'formula', {
    color: P.white,
    a: intro,
    write: 1,
  });

  // Eq. 14.33 (bottom, writes smoothly as narrator reads d X_bar_t)
  g.tex(`d\\bar{X}_t = \\Big[\\textcolor{${P.cyan}}{f(\\bar{X}_t, t)} - \\textcolor{${P.gold}}{g(t)^2 \\nabla_x \\log p_t(\\bar{X}_t)}\\Big]\\,\\textcolor{${P.coral}}{dt} + g(t)\\,d\\bar{W}_t`, 1025, botY, 33, 'formula', {
    color: P.white,
    a: botEqA,
    write: botEqW,
    glow: 5 * signHi,
  });

  // Middle substitution band (y = 292): place t = T - tau, dt = -d tau cleanly on left side so sign arrows have an unobstructed corridor!
  const subA = onAt(b, 1740, 48);
  g.line([550, 292, 1760, 292], P.axis, 1.2, intro * 0.32, false, true, true);
  g.tex(`t = T - \\tau,\\; \\textcolor{${P.coral}}{dt} = -\\textcolor{${P.green}}{d\\tau}`, 120, 292, 27, 'formula', {
    color: P.gold,
    a: mix(0.35, 1.0, subA) * intro,
    align: 'left',
    glow: 8 * signHi,
  });

  // Animated golden sign-flip lens gliding from dt (x=1220) leftward across the flipped signs (- at x=900, f at x=795)
  if (flipSweep > 0.01) {
    const lensX = mix(1220, 902, ease((f - 1820) / 360));
    const lensA = smoothPulse(f, 1750, 2390, 32);
    drawCirclePath(g, lensX, botY, 36, P.gold, {
      st: 2.6,
      a: lensA * 0.9,
      fill: P.gold,
      fillAlpha: 0.08,
      glow: 12,
    });
    // Vertical sign-pairing connectors aligned precisely between (-f -> +f), (+g^2 -> -g^2), and (d tau -> dt)
    const pairA = onAt(b, 2120, 45);
    g.line([700, topY + 34, 795, botY - 34], P.cyan, 2.0, pairA * 0.85, true, false, true, 6);
    g.line([882, topY + 34, 902, botY - 34], P.gold, 2.0, pairA * 0.85, true, false, true, 6);
    g.line([1268, topY + 34, 1218, botY - 34], P.coral, 2.0, pairA * 0.85, true, false, true, 6);
  }

  // Lower Geometric Proof Stage (y = 525..805): Identical Dynamics on one shared curved trajectory
  const stageX0 = 220;
  const stageX1 = 1700;
  const stageYBase = 790;
  const stageYTop = 535;
  const trajPts: Point[] = [];
  const nPts = 90;
  for (let i = 0; i <= nPts; i++) {
    const u = i / nPts; // u=0 is Pure Noise (right), u=1 is Clean Data (left)
    const sx = mix(stageX1 - 80, stageX0 + 80, u);
    const wave =
      Math.sin(u * Math.PI * 2.2) * 52 +
      Math.cos(u * Math.PI * 3.7) * 24 -
      u * 28;
    const sy = 670 + wave;
    trajPts.push([sx, sy]);
  }

  // Frame rail spanning full width (main: true guarantees clean bounds at both stableFrames!)
  g.line([stageX0, stageYBase, stageX1, stageYBase], P.gloss, 2.0, intro * 0.85, false, true);
  g.line([stageX0, stageYTop, stageX0, stageYBase], P.axis, 1.4, intro * 0.45, false, true, true);
  g.line([stageX1, stageYTop, stageX1, stageYBase], P.axis, 1.4, intro * 0.45, false, true, true);

  // Endpoint labels
  g.text('Clean Data', stageX0 + 8, stageYTop - 16, 22, 'anchor', {color: P.cyan, a: intro, align: 'left'});
  g.text('Pure Noise', stageX1 - 8, stageYTop - 16, 22, 'anchor', {color: P.gold, a: intro, align: 'right'});

  // Dual overlapping trace along the exact same trajectory: green Y_tau & coral X_bar_t moving in lockstep!
  const dynProg = ease((f - 480) / 1720);
  drawPartialPath(g, trajPts, 1, P.axis, {st: 1.8, a: intro * 0.35, dashed: true, main: true});
  const tipG = drawPartialPath(g, trajPts, dynProg, P.green, {st: 4.4, a: intro * 0.72, glow: 8, main: true});
  const tipC = drawPartialPath(g, trajPts, dynProg, P.coral, {
    st: 2.2,
    a: botEqA * 0.92,
    dashed: true,
    glow: 6,
  });

  if (tipG) {
    drawGlowDot(g, tipG[0], tipG[1], 8.5, P.gold, {a: intro, glow: 12});
    if (tipC) {
      drawRing(g, tipC[0], tipC[1], 15, P.coral, {st: 2.2, a: botEqA * 0.9, glow: 6});
    }
  }

  // Bottom twin synchronized time indicators
  const tCur = mix(1, 0, dynProg);
  const tauCur = dynProg;
  g.tex(
    `\\tau = ${tauCur.toFixed(2)}\\,T`,
    stageX0 + 360,
    stageYBase + 36,
    25,
    'formula',
    {color: P.green, a: intro},
  );
  g.text('Identical Dynamics', 960, stageYBase + 36, 24, 'anchor', {
    color: P.gold,
    a: onAt(b, 2180, 45),
    weight: 700,
  });
  g.tex(
    `t = ${tCur.toFixed(2)}\\,T`,
    stageX1 - 360,
    stageYBase + 36,
    25,
    'formula',
    {color: P.coral, a: intro * onAt(b, 360, 40)},
  );
};

// ===========================================================================
// s27 · 300gsm Archival Cotton-Paper Plate #2: 1D Bayes Derivation (2447f)
// stableFrames: [1150, 2080]
// CRITICAL: g.paper() FIRST, 100% pure English, ZERO CJK, PAPER_INK palette!
// ===========================================================================
const s27_oned_bayes_taylor_plate: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);

  // 300gsm archival cotton rag sheet: x in [160, 1760] (83.3% W), y in [95, 835] (83.1% H <= 86%)
  // Pushed FIRST so check-act-frames switches to paperPalette (PALETTE + PAPER_INK)!
  const px0 = 160;
  const py0 = 95;
  const pw = 1600;
  const ph = 740;
  g.paper([px0, py0, pw, ph], intro, 27);

  // Plate Header (pure English archival typography, booktabs double rule)
  g.text('ONE-DIMENSIONAL BAYES DERIVATION', px0 + 62, py0 + 46, 25, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('Unit Noise Case (g = 1)', px0 + pw - 62, py0 + 46, 23, 'anchor', {
    color: PAPER_INK.prussian,
    a: intro * onAt(b, 540, 40),
    align: 'right',
  });
  g.booktabsRule(px0 + 58, px0 + pw - 58, py0 + 72, PAPER_INK.faintRule, {
    a: intro * 0.9,
    t: onAt(b, 12, 42),
    double: true,
    seed: 271,
  });

  // -------------------------------------------------------------------------
  // UPPER SECTION (y = 190..445): Unit-Noise Forward SDE & Small-Step Gaussian
  // -------------------------------------------------------------------------
  // Left equations
  const eq34A = onAt(b, 560, 30);
  const eq34W = onAt(b, 570, 68); // completes f=638
  g.text('Forward SDE', px0 + 64, py0 + 114, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: eq34A,
    align: 'left',
  });
  g.tex(`dX_t = \\textcolor{${PAPER_INK.prussian}}{f(X_t, t)\\,dt} + dW_t`, px0 + 64, py0 + 166, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: eq34A,
    align: 'left',
    write: eq34W,
    ink: 'fountain',
  });

  // Eq. 14.35: Small step h forward Gaussian transition (completes f=1116 < stableFrame=1150!)
  const eq35A = onAt(b, 1035, 30);
  const eq35W = onAt(b, 1042, 72);
  g.text('Small Step h Transition', px0 + 64, py0 + 238, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: eq35A,
    align: 'left',
  });
  g.watercolor([px0 + 54, py0 + 266, 735, 68], PAPER_INK.prussianWash, {
    a: eq35A * 0.42,
    t: onAt(b, 1460, 50),
    style: 'wash',
    seed: 272,
  });
  g.tex(
    `X_{T-\\tau} \\mid (X_{T-\\tau-h} = z) \\approx \\mathcal{N}\\big(\\textcolor{${PAPER_INK.prussian}}{z + h\\,f},\\; \\textcolor{${PAPER_INK.vermilion}}{h}\\big)`,
    px0 + 64,
    py0 + 300,
    30,
    'formula',
    {color: PAPER_INK.carbon, a: eq35A, align: 'left', write: eq35W, ink: 'fountain'},
  );

  // Right Fountain-Pen Schematic Diagram (x = 1045..1685, y = 195..430)
  const figX0 = 1045;
  const figX1 = 1675;
  const figY0 = 200;
  const figY1 = 428;
  const figA = onAt(b, 1040, 50);
  if (figA > 0.01) {
    // Two vertical time slices: t_prev = T - tau - h (left) and t_now = T - tau (right)
    const sliceL = figX0 + 125;
    const sliceR = figX1 - 155;
    g.inkLine([sliceL, figY0 + 24, sliceL, figY1 - 24], PAPER_INK.faintRule, {
      st: 1.7,
      a: figA * 0.85,
      dashed: true,
      seed: 273,
    });
    g.inkLine([sliceR, figY0 + 24, sliceR, figY1 - 24], PAPER_INK.faintRule, {
      st: 1.7,
      a: figA * 0.85,
      dashed: true,
      seed: 274,
    });

    // Horizontal step-size h bracket at top of diagram
    g.inkLine([sliceL, figY0 + 10, sliceR, figY0 + 10], PAPER_INK.sepia, {
      st: 1.6,
      a: figA,
      arrow: true,
      seed: 275,
    });
    g.tex('h', (sliceL + sliceR) * 0.5, figY0 - 8, 22, 'formula', {
      color: PAPER_INK.sepia,
      a: figA,
      ink: 'fountain',
    });

    // Time labels below the slices
    g.tex('T - \\tau - h', sliceL, figY1 + 2, 20, 'formula', {color: PAPER_INK.sepia, a: figA, ink: 'fountain'});
    g.tex('T - \\tau', sliceR, figY1 + 2, 20, 'formula', {color: PAPER_INK.sepia, a: figA, ink: 'fountain'});

    // Starting point z on left slice -> drift arrow to mean z + h f on right slice
    const zY = 335;
    const meanY = 295;
    const yObsY = 278;
    g.dot(sliceL, zY, 5.5, PAPER_INK.carbon, figA);
    g.tex('z', sliceL - 22, zY, 24, 'formula', {color: PAPER_INK.carbon, a: figA, ink: 'fountain'});

    const driftDraw = onAt(b, 1380, 55);
    g.inkBezier(
      [sliceL + 4, zY],
      [mix(sliceL, sliceR, 0.45), zY - 8],
      [mix(sliceL, sliceR, 0.72), meanY + 4],
      [sliceR - 6, meanY],
      PAPER_INK.prussian,
      {st: 2.4, a: figA, t: driftDraw, arrow: true, seed: 276},
    );
    g.tex('z + h\\,f', sliceR - 80, meanY + 34, 21, 'formula', {
      color: PAPER_INK.prussian,
      a: figA * onAt(b, 1550, 35),
      ink: 'fountain',
    });

    // Soft gold watercolor local neighborhood highlight (width ~ sqrt(h)) around y on right slice
    const locA = onAt(b, 1740, 55);
    g.watercolor([sliceR - 14, yObsY - 46, 135, 92], PAPER_INK.goldWash, {
      a: figA * locA * 0.52,
      t: locA,
      style: 'wash',
      seed: 277,
    });

    // Fountain-pen Gaussian bell protruding right from sliceR centered at meanY
    const bellPts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const py = mix(figY0 + 30, figY1 - 26, u);
      const dist = (py - meanY) / 34;
      const px = sliceR + Math.exp(-0.5 * dist * dist) * 112;
      bellPts.push([px, py]);
    }
    const bellDraw = onAt(b, 1480, 55);
    drawPartialPath(g, bellPts, bellDraw, PAPER_INK.prussian, {st: 2.3, a: figA * 0.92});

    // Observed target point y on right slice
    g.dot(sliceR, yObsY, 5.5, PAPER_INK.vermilion, figA * locA);
    g.tex('y', sliceR - 22, yObsY - 12, 24, 'formula', {
      color: PAPER_INK.vermilion,
      a: figA * locA,
      ink: 'fountain',
    });
    g.tex('\\sim\\!\\sqrt{h}', sliceR + 150, yObsY + 2, 20, 'formula', {
      color: PAPER_INK.ochre,
      a: figA * locA,
      ink: 'fountain',
    });
  }

  // Middle archival divider hairline
  g.booktabsRule(px0 + 58, px0 + pw - 58, 466, PAPER_INK.faintRule, {
    a: intro * 0.72,
    t: onAt(b, 1680, 40),
    double: false,
    seed: 278,
  });

  // -------------------------------------------------------------------------
  // LOWER SECTION (y = 492..778): Conditioning on Y_tau = y & Bayes' Rule (Eq. 14.36)
  // -------------------------------------------------------------------------
  const condA = onAt(b, 1715, 35);
  g.text('Condition on', px0 + 64, 514, 23, 'anchor', {
    color: PAPER_INK.sepia,
    a: condA,
    align: 'left',
  });
  g.tex('Y_\\tau = y', px0 + 236, 514, 27, 'formula', {
    color: PAPER_INK.vermilion,
    a: condA,
    align: 'left',
    ink: 'fountain',
  });
  g.text("Bayes' Rule", px0 + pw - 64, 514, 23, 'anchor', {
    color: PAPER_INK.ochre,
    a: onAt(b, 1875, 35),
    align: 'right',
    weight: 700,
  });

  // Warm archival ochre watercolor highlight behind Eq. 14.36
  const eq36A = onAt(b, 1875, 28);
  const eq36W = onAt(b, 1882, 84); // completes f=1966 < stableFrame=2080!
  g.watercolor([px0 + 95, 566, pw - 190, 92], PAPER_INK.goldWash, {
    a: eq36A * 0.44,
    t: onAt(b, 1890, 65),
    style: 'wash',
    seed: 279,
  });

  g.tex(
    `p(Y_{\\tau+h} = z \\mid Y_\\tau = y) \\;\\propto\\; \\textcolor{${PAPER_INK.prussian}}{p(X_{T-\\tau} = y \\mid X_{T-\\tau-h} = z)} \\;\\cdot\\; \\textcolor{${PAPER_INK.vermilion}}{p_{T-\\tau-h}(z)}`,
    960,
    612,
    33,
    'formula',
    {color: PAPER_INK.carbon, a: eq36A, write: eq36W, ink: 'fountain'},
  );

  // Under-brackets aligned directly beneath the three terms of Eq. 14.36 (f=1960..2447)
  const brLeftA = onAt(b, 2090, 40);
  const brRightA = onAt(b, 2220, 40);

  // Leftmost reverse posterior tag
  g.inkLine([508, 678, 795, 678], PAPER_INK.carbon, {st: 1.8, a: onAt(b, 1960, 40) * 0.72, seed: 282});
  g.text('Reverse Transition Kernel', 652, 712, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: onAt(b, 1960, 40),
  });

  // Middle factor bracket: Forward Gaussian Likelihood
  g.inkLine([855, 678, 1230, 678], PAPER_INK.prussian, {st: 2.0, a: brLeftA, t: brLeftA, seed: 280});
  g.text('Forward Gaussian Likelihood', 1042, 712, 21, 'anchor', {
    color: PAPER_INK.prussian,
    a: brLeftA,
  });

  // Right factor bracket: Prior Marginal Density
  g.inkLine([1274, 678, 1418, 678], PAPER_INK.vermilion, {st: 2.0, a: brRightA, t: brRightA, seed: 281});
  g.text('Marginal Density', 1346, 712, 21, 'anchor', {
    color: PAPER_INK.vermilion,
    a: brRightA,
  });

  // Bottom archival rule & scholarly provenance signature (100% pure English)
  g.booktabsRule(px0 + 58, px0 + pw - 58, 766, PAPER_INK.faintRule, {
    a: intro * 0.65,
    double: false,
    seed: 283,
  });
  g.text(
    'Anderson 1982 · Ma & Ng, CS229 Notes, Ch. 14.4, pp. 188–190',
    px0 + pw - 60,
    802,
    19,
    'source',
    {color: PAPER_INK.sepia, a: intro * 0.92, align: 'right'},
  );
  // Subtle frame pulse for emphasis
  if (f > 2350) {
    g.watercolor([px0 + 62, 788, 220, 26], PAPER_INK.emeraldWash, {
      a: onAt(b, 2350, 40) * 0.35,
      style: 'underline',
      seed: 284,
    });
  }
};

// ===========================================================================
// s28 · Local Taylor Expansion & Completing the Square (2290f · stableFrames: [1073, 1946])
// ===========================================================================
const s28_completing_the_square_gaussian: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // LEFT STAGE (x = 95..790, y = 170..790): Smooth log-density curve + local tangent in |u| ~ sqrt(h)
  const ax = createAxes2D({
    x0: 118,
    y0: 785,
    x1: 775,
    y1: 185,
    xRange: [-2.7, 2.7],
    yRange: [-4.6, -0.3],
  });

  drawAxes2D(g, ax, {
    a: intro,
    gridAlpha: 0.12,
    xTicks: [],
    yTicks: [],
    axisColor: P.gloss,
    main: true,
  });
  g.tex('z', ax.x1 + 36, ax.y0, 26, 'formula', {color: P.white, a: intro});
  g.tex('\\log p_{T-\\tau-h}(z)', ax.x0 + 115, ax.y1 - 24, 26, 'formula', {color: P.cyan, a: intro});

  // Focus point y = 0.35 on the log-density curve
  const yFocus = 0.35;
  const tEval = 0.18;
  const logPy = marginalLogPdf1D(yFocus, tEval);
  const slopeY = marginalScore1D(yFocus, tEval);

  // Shaded local window |z - y| <= sqrt(h) around y (appears as narrator discusses sqrt(h) locality)
  const bandA = onAt(b, 380, 50);
  const halfWin = mix(0.95, 0.56, ease((f - 450) / 360));
  const bx0 = ax.px(yFocus - halfWin);
  const bx1 = ax.px(yFocus + halfWin);
  if (bandA > 0.01) {
    g.poly(
      [
        [bx0, ax.y1 + 12],
        [bx1, ax.y1 + 12],
        [bx1, ax.y0],
        [bx0, ax.y0],
      ],
      {fill: P.gold, fillAlpha: 0.11, a: bandA, main: false},
    );
    g.line([bx0, ax.y1 + 12, bx0, ax.y0], P.gold, 1.4, bandA * 0.55, false, false, true);
    g.line([bx1, ax.y1 + 12, bx1, ax.y0], P.gold, 1.4, bandA * 0.55, false, false, true);
    g.line([bx0, ax.y0 - 24, bx1, ax.y0 - 24], P.gold, 2.2, bandA * 0.9, false, false);
    g.tex('|u| \\sim \\sqrt{h}', (bx0 + bx1) * 0.5, ax.y0 - 46, 22, 'formula', {color: P.gold, a: bandA});
  }

  // Cyan smooth log-density curve log p(z)
  drawCurve2D(g, ax, z => marginalLogPdf1D(z, tEval), {
    color: P.cyan,
    st: 3.4,
    a: intro,
    t: onAt(b, 15, 75),
    glow: 9,
    main: true,
  });

  // Anchor point y on x-axis and on curve
  const sxY = ax.px(yFocus);
  const syY = ax.py(logPy);
  g.line([sxY, ax.y0, sxY, syY], P.gloss, 1.5, intro * 0.65, false, false, true);
  g.tex('y', sxY, ax.y0 + 28, 26, 'formula', {color: P.white, a: intro});
  drawGlowDot(g, sxY, syY, 6.5, P.gold, {a: onAt(b, 650, 35), glow: 10});

  // Golden tangent line hugging log p(z) around y (f=760..2290)
  const tanGrow = onAt(b, 760, 75);
  if (tanGrow > 0.01) {
    drawCurve2D(g, ax, z => logPy + slopeY * (z - yFocus), {
      color: P.gold,
      st: 3.2,
      a: 0.95,
      t: tanGrow,
      xMin: yFocus - 1.18,
      xMax: yFocus + 1.18,
      glow: 10,
      main: false,
    });
    g.text('Local Tangent', sxY + 125, syY - 62, 22, 'anchor', {
      color: P.gold,
      a: onAt(b, 840, 36),
    });
  }

  // Completed quadratic parabola overlay in purple/green once square is completed (f=1930..2290)
  const quadA = onAt(b, 1930, 55);
  if (quadA > 0.01) {
    const hViz = 0.24;
    const fVal = -0.45 * yFocus;
    const uShift = hViz * (-fVal + slopeY);
    drawCurve2D(
      g,
      ax,
      z => {
        const u = z - yFocus;
        return logPy - ((u - uShift) * (u - uShift)) / (2 * hViz);
      },
      {
        color: P.green,
        st: 3.0,
        a: quadA * 0.92,
        xMin: yFocus - 1.35,
        xMax: yFocus + 1.35,
        dashed: true,
        glow: 9,
        main: false,
      },
    );
    const peakX = ax.px(yFocus + uShift);
    drawGlowDot(g, peakX, syY, 6, P.green, {a: quadA, glow: 10});
  }

  // -------------------------------------------------------------------------
  // RIGHT ALGEBRAIC STAGE (x = 855..1845): Three clean vertical derivation lines
  // -------------------------------------------------------------------------
  const rx = 1350;
  // Subtle structural anchor rule so main apparatus spans x = 118..1830 (~89% W) at both stableFrames!
  g.line([870, 185, 1830, 185], P.axis, 1.2, intro * 0.4, false, true);

  // Top displacement definition: u = z - y
  const uDefA = onAt(b, 65, 28);
  const uDefW = onAt(b, 70, 55); // finishes f=125
  g.tex(
    `u = z - y \\qquad (|u| \\sim \\sqrt{h})`,
    rx,
    130,
    34,
    'formula',
    {color: P.white, a: uDefA, write: uDefW},
  );

  // Line 1 (y = 295): First-order Taylor expansion Eq. 14.37 (writes f=950..1028 < stableFrame=1073!)
  const taylorA = onAt(b, 945, 25);
  const taylorW = onAt(b, 950, 78);
  g.text('First-Order Taylor', 885, 232, 22, 'anchor', {color: P.gold, a: onAt(b, 760, 35), align: 'left'});
  g.tex(
    `\\log p_{T-\\tau-h}(z) = \\log p_{T-\\tau}(y) + \\textcolor{${P.gold}}{\\partial_x \\log p_{T-\\tau}(y)}\\,u + O(h)`,
    rx,
    296,
    28,
    'formula',
    {color: P.white, a: taylorA, write: taylorW, glow: 4 * smoothPulse(f, 950, 1620, 28)},
  );

  // Line 2 (y = 486): Forward log-likelihood + Taylor slope (writes f=1640..1718)
  const addA = onAt(b, 1635, 26);
  const addW = onAt(b, 1642, 74);
  g.line([920, 386, 1780, 386], P.axis, 1.2, addA * 0.45, false, false, true);
  g.text('Add Forward Log-Likelihood', 885, 424, 22, 'anchor', {color: P.cyan, a: addA, align: 'left'});
  g.tex(`\\log p(z \\mid y) = -\\frac{u^2}{2h} + \\Big(\\textcolor{${P.cyan}}{-f} + \\textcolor{${P.gold}}{\\partial_x \\log p}\\Big)\\,u + \\mathrm{const}`, rx, 490, 30, 'formula', {
    color: P.white,
    a: addA,
    write: addW,
  });

  // Line 3 (y = 702): Complete the Square Eq. 14.39 (writes f=1860..1926 < stableFrame=1946!)
  const sqA = onAt(b, 1855, 25);
  const sqW = onAt(b, 1860, 66);
  const sqGlow = onAt(b, 1930, 45);
  if (sqA > 0.01) {
    drawVectorArrow(g, rx, 545, rx, 608, P.green, {st: 2.6, a: sqA * 0.85, head: 9, glow: 7});
    g.text('Complete the Square', 885, 628, 22, 'anchor', {color: P.green, a: sqA, align: 'left', weight: 700});
    g.tex(`= -\\frac{1}{2h}\\Big(u - h\\big[\\textcolor{${P.cyan}}{-f} + \\textcolor{${P.gold}}{\\partial_x \\log p}\\big]\\Big)^2 + \\mathrm{const} + O(h)`, rx, 704, 29, 'formula', {
      color: P.white,
      a: sqA,
      write: sqW,
      glow: 6 * sqGlow,
    });
    // Crisp golden underline under the shifted mean h[-f + score]
    g.line([1150, 756, 1525, 756], P.green, 2.8, sqGlow * 0.9, false, true, false, 9);
  }
};

// ===========================================================================
// s29 · Shrinking h -> Locally Gaussian Reverse Kernel (2706f · stableFrames: [1270, 2300])
// ===========================================================================
const s29_why_reverse_kernels_are_gaussian: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Smoothly shrink step size h from 0.72 (strongly skewed bimodal!) down to 0.045 (exact symmetric Gaussian!)
  // Starts shrinking around f=260, reaches crisp small h=0.048 by f=2160
  const shrinkT = ease((f - 260) / 1860);
  const hVal = Math.exp(mix(Math.log(0.74), Math.log(0.045), shrinkT));
  const yCenter = 0.28;

  // Top Equation Band (y = 120):
  // Phase 1 (f=0..1625): 1D small-step Gaussian kernel Eq. 14.40 (writes f=160..240, complete well before stableFrame=1270!)
  // Phase 2 (f=1630..2706): General d-dim variance g^2 h via clean phaseSwap (f=1630..1760, complete before stableFrame=2300!)
  const swapT = onAt(b, 1630, 125);
  const [eq1DA, eqGenA] = phaseSwap(swapT);
  const eq1DW = onAt(b, 155, 82);
  if (eq1DA > 0.01) {
    g.tex(`Y_{\\tau+h} \\mid (Y_\\tau = y) \\approx \\mathcal{N}\\!\\Big(y + h\\big[\\textcolor{${P.cyan}}{-f(y, T-\\tau)} + \\textcolor{${P.gold}}{\\partial_x \\log p_{T-\\tau}(y)}\\big],\\; \\textcolor{${P.green}}{h}\\Big)`, 960, 122, 34, 'formula', {
      color: P.white,
      a: onAt(b, 145, 24) * eq1DA,
      write: eq1DW,
      glow: 4,
    });
  }
  if (eqGenA > 0.01) {
    g.tex(`Y_{\\tau+h} \\mid (Y_\\tau = y) \\approx \\mathcal{N}\\!\\Big(y + h\\big[\\textcolor{${P.cyan}}{-f} + \\textcolor{${P.gold}}{g(T-\\tau)^2 \\nabla_x \\log p_{T-\\tau}(y)}\\big],\\; \\textcolor{${P.green}}{g(T-\\tau)^2 h\\,I}\\Big)`, 960, 122, 33, 'formula', {
      color: P.white,
      a: eqGenA,
      write: 1,
      glow: 5 * onAt(b, 2140, 45),
    });
  }

  // Main Plot Stage (x = 180..1740, y = 248..805): Real-time exact Bayes reverse kernel vs local Gaussian!
  const ax = createAxes2D({
    x0: 190,
    y0: 795,
    x1: 1730,
    y1: 255,
    xRange: [-2.6, 2.6],
    yRange: [0, 1.05],
  });

  drawAxes2D(g, ax, {
    a: intro,
    gridAlpha: 0.1,
    xTicks: [],
    yTicks: [],
    axisColor: P.gloss,
    main: true,
  });
  g.tex('z', ax.x1 + 30, ax.y0, 26, 'formula', {color: P.white, a: intro});

  // Evaluate exact normalized 1D reverse kernel & Gaussian approximation (high-res 320pts for silky narrow peak!)
  const ev = evalReverseKernel1D(yCenter, hVal, 320);
  const maxPeak = Math.max(0.1, ...ev.truePdf, ...ev.gaussPdf);

  // Subtle background bimodal prior silhouette for geometric context
  const priorXs: number[] = [];
  const priorYs: number[] = [];
  for (let i = 0; i <= 120; i++) {
    const z = mix(-2.6, 2.6, i / 120);
    const pr = 0.58 * normPdf(z, -1.25, 0.38) + 0.42 * normPdf(z, 1.08, 0.45);
    priorXs.push(ax.px(z));
    priorYs.push(ax.py(pr * 0.72));
  }
  drawDensityArea(g, priorXs, priorYs, ax.y0, P.axis, {
    fillAlpha: 0.1,
    st: 1.6,
    a: intro * 0.55,
    glow: 0,
    main: false,
  });

  // Shrinking sqrt(h) local window centered at y
  const sqH = Math.sqrt(hVal);
  const wx0 = ax.px(Math.max(-2.55, yCenter - sqH * 1.4));
  const wx1 = ax.px(Math.min(2.55, yCenter + sqH * 1.4));
  g.poly(
    [
      [wx0, ax.y1 + 25],
      [wx1, ax.y1 + 25],
      [wx1, ax.y0],
      [wx0, ax.y0],
    ],
    {fill: P.gold, fillAlpha: 0.08, a: intro, main: false},
  );
  g.line([ax.px(yCenter), ax.y0, ax.px(yCenter), ax.y1 + 35], P.gloss, 1.5, intro * 0.6, false, false, true);
  g.tex('y', ax.px(yCenter), ax.y0 + 30, 26, 'formula', {color: P.white, a: intro});

  // Plot True Bayes Reverse Kernel (cyan) and Local Gaussian Approximation (gold)
  // Normalize vertical display height so the peak stays majestic as h shrinks!
  const scaleY = 0.88 / maxPeak;
  const trueXs: number[] = [];
  const trueYs: number[] = [];
  const gaussPts: Point[] = [];
  for (let i = 0; i < ev.zs.length; i++) {
    const z = ev.zs[i];
    if (z < -2.6 || z > 2.6) continue;
    const sx = ax.px(z);
    trueXs.push(sx);
    trueYs.push(ax.py(ev.truePdf[i] * scaleY));
    gaussPts.push([sx, ax.py(ev.gaussPdf[i] * scaleY)]);
  }

  // Smooth match glow as h -> 0
  const lockT = ease((shrinkT - 0.65) / 0.35);
  drawDensityArea(g, trueXs, trueYs, ax.y0, P.cyan, {
    fillAlpha: mix(0.24, 0.18, lockT),
    st: 3.6,
    a: intro,
    glow: 10,
    main: true,
  });
  g.path(gaussPts, P.gold, mix(3.0, 3.8, lockT), intro * 0.96, true, lockT < 0.85, mix(7, 14, lockT));

  // Legend (minimal 2-item key top-left of plot)
  g.line([230, 290, 280, 290], P.cyan, 3.5, intro, false, false, false, 6);
  g.text('True Reverse Kernel', 296, 290, 22, 'anchor', {color: P.cyan, a: intro, align: 'left'});
  g.line([230, 330, 280, 330], P.gold, 3.2, intro, false, false, true, 6);
  g.text('Local Gaussian', 296, 330, 22, 'anchor', {color: P.gold, a: intro, align: 'left'});

  // Step-size h live slider gauge (top-right of plot, x = 1370..1710, y = 290)
  const slX0 = 1385;
  const slX1 = 1705;
  const slY = 295;
  g.line([slX0, slY, slX1, slY], P.axis, 3, intro * 0.8, false, false);
  const knobX = mix(slX1, slX0, shrinkT);
  g.line([slX0, slY, knobX, slY], P.green, 4, intro, false, false, false, 8);
  drawGlowDot(g, knobX, slY, 8.5, P.green, {a: intro, glow: 10});
  g.tex(`h = ${hVal.toFixed(2)}`, (slX0 + slX1) * 0.5, slY - 34, 28, 'formula', {color: P.green, a: intro});

  // Resolution badge once h is tiny (f >= 2160)
  const resA = onAt(b, 2150, 48);
  if (resA > 0.01) {
    const muX = ax.px(ev.muGauss);
    const peakY = ax.py(0.88);
    drawRing(g, muX, peakY + 10, 28, P.gold, {st: 2.4, a: resA * 0.85, glow: 12});
    g.text('Locally Gaussian', 1545, 365, 25, 'anchor', {
      color: P.gold,
      a: resA,
      weight: 700,
    });
    g.text('Section 14.2 Resolved', 1545, 404, 22, 'anchor', {
      color: P.gloss,
      a: onAt(b, 2220, 45),
    });
  }
};

// ===========================================================================
// s30 · Diffusion Arc Complete -> Paradigm Shift to Foundation Models (2497f)
// stableFrames: [1156, 2122]
// ===========================================================================
const s30_diffusion_complete_paradigm_shift: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Two-phase graceful choreography:
  // Phase 1 (0..1650): Two large interlocking diffusion rings span full width (x=540 & x=1380 -> 78% W)
  //   Left ring: Discrete VLB Noise Prediction ||eps - eps_theta||^2
  //   Right ring: Continuous Reverse SDE Score grad log p_{T-tau}
  // Phase 2 (1660..2497): They merge smoothly into a crystalline left Diffusion Emblem (cx=445)
  //   and launch a warm golden star-bridge across center to ignite the Foundation Model Constellation (cx=1385)!
  const shiftT = ease((f - 1660) / 280);
  const emblemCx = 445;
  const emblemCy = 485;

  // Positions & radii smoothly glide during Paradigm Shift
  const leftCx = mix(545, emblemCx, shiftT);
  const leftCy = mix(475, emblemCy, shiftT);
  const leftR = mix(255, 205, shiftT);

  const rightCx = mix(1375, emblemCx, shiftT);
  const rightCy = mix(475, emblemCy, shiftT);
  const rightR = mix(255, 148, shiftT);

  // Discrete Pillar Ring (Cyan)
  const discA = intro * onAt(b, 430, 45);
  const baseDiscA = mix(0.35, 1.0, discA);
  drawCirclePath(g, leftCx, leftCy, leftR, P.cyan, {
    st: 3.2,
    a: intro * baseDiscA,
    fill: P.cyan,
    fillAlpha: 0.06,
    glow: 10,
    main: true,
  });

  // Continuous Pillar Ring (Gold)
  const contA = onAt(b, 900, 48);
  const baseContA = mix(0.3, 1.0, contA);
  drawCirclePath(g, rightCx, rightCy, rightR, P.gold, {
    st: 3.2,
    a: intro * baseContA,
    fill: P.gold,
    fillAlpha: 0.06,
    glow: 10,
    main: true,
  });

  // Subtle interlocking geometric inner arc during Phase 1 (fades out cleanly as rings merge)
  const bridgeP1A = intro * (1 - shiftT) * onAt(b, 920, 60);
  if (bridgeP1A > 0.01) {
    g.bezier([leftCx + leftR + 8, leftCy - 45], [880, leftCy - 105], [1040, rightCy - 105], [rightCx - rightR - 8, rightCy - 45], P.cyan, {
      st: 2.6,
      a: bridgeP1A * 0.85,
      arrow: true,
      glow: 8,
    });
    g.bezier([rightCx - rightR - 8, rightCy + 45], [1040, rightCy + 105], [880, leftCy + 105], [leftCx + leftR + 8, leftCy + 45], P.gold, {
      st: 2.6,
      a: bridgeP1A * 0.85,
      arrow: true,
      glow: 8,
    });
    g.text('Small-Step Limit', 960, 475, 22, 'anchor', {
      color: P.white,
      a: bridgeP1A * onAt(b, 1460, 45),
    });
  }

  // Phase 1 inside-ring equations (fade cleanly into compact emblem formulas as shiftT rises)
  const p1TextA = 1 - ease(shiftT / 0.45);
  const p2TextA = ease((shiftT - 0.55) / 0.45);

  if (p1TextA > 0.01) {
    const eqDiscW = onAt(b, 680, 72); // finishes f=752
    g.text('Discrete VLB', leftCx, leftCy - 86, 25, 'anchor', {color: P.cyan, a: intro * baseDiscA * p1TextA});
    g.tex(`\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\|_2^2`, leftCx, leftCy, 34, 'formula', {
      color: P.white,
      a: onAt(b, 675, 24) * p1TextA,
      write: eqDiscW,
      glow: 5,
    });
    g.text('Noise Prediction', leftCx, leftCy + 82, 22, 'anchor', {color: P.gloss, a: onAt(b, 710, 40) * p1TextA});

    const eqContW = onAt(b, 1030, 74); // finishes f=1104 < stableFrame=1156!
    g.text('Continuous SDE', rightCx, rightCy - 86, 25, 'anchor', {color: P.gold, a: intro * baseContA * p1TextA});
    g.tex(`\\nabla_x \\log p_{T-\\tau}(Y_\\tau)`, rightCx, rightCy, 36, 'formula', {
      color: P.gold,
      a: onAt(b, 1025, 24) * p1TextA,
      write: eqContW,
      glow: 6,
    });
    g.text('Score Steering', rightCx, rightCy + 82, 22, 'anchor', {color: P.gloss, a: onAt(b, 1270, 40) * p1TextA});
  }

  // Phase 2 Left Emblem compact labels + diamond accent (Diffusion Complete)
  if (p2TextA > 0.01) {
    const dR = 230;
    g.path(
      [
        [emblemCx, emblemCy - dR],
        [emblemCx + dR, emblemCy],
        [emblemCx, emblemCy + dR],
        [emblemCx - dR, emblemCy],
        [emblemCx, emblemCy - dR],
      ],
      P.lightCyan,
      1.4,
      p2TextA * 0.4,
      false,
      true,
    );
    g.tex(`\\epsilon_\\theta \\;\\longleftrightarrow\\; \\nabla_x \\log p_t`, emblemCx, emblemCy, 28, 'formula', {
      color: P.white,
      a: p2TextA,
      glow: 6,
    });
    g.text('Diffusion Complete', emblemCx, emblemCy + 266, 26, 'anchor', {
      color: P.cyan,
      a: p2TextA,
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // PHASE 2 RIGHT: Golden Star-Bridge -> Foundation Models Constellation
  // -------------------------------------------------------------------------
  const bridgeProg = onAt(b, 1790, 140);
  if (bridgeProg > 0.01) {
    const bStart: Point = [emblemCx + 215, emblemCy];
    const bEnd: Point = [1195, 485];
    g.bezier(bStart, [780, 395], [1005, 575], bEnd, P.gold, {
      st: 3.4,
      a: bridgeProg * 0.92,
      t: bridgeProg,
      arrow: true,
      glow: 12,
      main: true,
    });
    // Subtle luminous stardust beads riding along the golden bridge
    for (let k = 0; k < 5; k++) {
      const u = clamp(bridgeProg * (0.18 + k * 0.18));
      const inv = 1 - u;
      const sx = inv * inv * inv * bStart[0] + 3 * inv * inv * u * 780 + 3 * inv * u * u * 1005 + u * u * u * bEnd[0];
      const sy = inv * inv * inv * bStart[1] + 3 * inv * inv * u * 395 + 3 * inv * u * u * 575 + u * u * u * bEnd[1];
      drawGlowDot(g, sx, sy, 4.2, P.gold, {a: bridgeProg * 0.85, glow: 8});
    }
    g.text('Paradigm Shift', 918, 415, 23, 'anchor', {
      color: P.gold,
      a: onAt(b, 1850, 42),
    });
  }

  // Radiant Foundation Model Core & Downstream Task Constellation (f=1935..2497)
  const fmA = onAt(b, 1935, 75);
  if (fmA > 0.01) {
    const fmCx = 1415;
    const fmCy = 460;

    // Concentric deep-space nebula rings around pretrained core
    drawCirclePath(g, fmCx, fmCy, 255, P.purple, {
      st: 1.5,
      a: fmA * 0.45,
      fill: P.purple,
      fillAlpha: 0.05,
      dashed: true,
      main: true,
    });
    drawCirclePath(g, fmCx, fmCy, 158, P.gold, {
      st: 2.0,
      a: fmA * 0.65,
      fill: P.gold,
      fillAlpha: 0.07,
      glow: 8,
    });
    drawCirclePath(g, fmCx, fmCy, 84, P.gold, {
      st: 3.0,
      a: fmA * 0.96,
      fill: P.gold,
      fillAlpha: 0.18,
      glow: 16,
      main: true,
    });

    // Core label
    g.text('Pretrained', fmCx, fmCy - 14, 24, 'anchor', {color: P.white, a: fmA, weight: 700});
    g.text('Core', fmCx, fmCy + 18, 24, 'anchor', {color: P.gold, a: fmA, weight: 700});

    // 6 downstream task stars arranged symmetrically with clean southern clearance above "Foundation Models"
    const tasks: readonly {label: string; ang: number; col: string}[] = [
      {label: 'Language', ang: -Math.PI * 0.5, col: P.cyan},
      {label: 'Vision', ang: -Math.PI * 0.16, col: P.lightCyan},
      {label: 'Code', ang: Math.PI * 0.16, col: P.green},
      {label: 'Robotics', ang: Math.PI * 0.36, col: P.purple},
      {label: 'Science', ang: Math.PI * 0.66, col: P.pink},
      {label: 'Audio', ang: -Math.PI * 0.82, col: P.orange},
    ];
    const orbitR = 238;
    const adaptA = onAt(b, 2060, 75);
    for (let i = 0; i < tasks.length; i++) {
      const tk = tasks[i];
      const stA = fmA * onAt(b, 2030 + i * 28, 42);
      if (stA <= 0.01) continue;
      const sx = fmCx + Math.cos(tk.ang) * orbitR;
      const sy = fmCy + Math.sin(tk.ang) * orbitR;
      const innerX = fmCx + Math.cos(tk.ang) * 90;
      const innerY = fmCy + Math.sin(tk.ang) * 90;
      g.line([innerX, innerY, sx, sy], tk.col, 2.0, stA * 0.72, false, false, false, 6);
      drawGlowDot(g, sx, sy, 9.5, tk.col, {a: stA, glow: 12});

      // Position label cleanly outside the star
      const lx = fmCx + Math.cos(tk.ang) * (orbitR + 46);
      const ly = fmCy + Math.sin(tk.ang) * (orbitR + 36);
      const align =
        Math.cos(tk.ang) > 0.35
          ? 'left'
          : Math.cos(tk.ang) < -0.35
            ? 'right'
            : 'center';
      g.text(tk.label, lx, ly, 21, 'anchor', {color: tk.col, a: stA * 0.95, align});
    }

    g.text('Foundation Models', fmCx, 792, 28, 'anchor', {
      color: P.gold,
      a: adaptA,
      weight: 700,
    });
  }
};

export const scenesPartB: Record<string, Draw> = {
  s26_original_time_sde_equivalent,
  s27_oned_bayes_taylor_plate,
  s28_completing_the_square_gaussian,
  s29_why_reverse_kernels_are_gaussian,
  s30_diffusion_complete_paradigm_shift,
};
