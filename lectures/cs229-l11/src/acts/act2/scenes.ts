// Stanford CS229 L11 · Act 2 (Deriving General EM, Tightness & the ELBO) — True 3B1B v4 Pure-English Gold.
// Principles:
//   1) ZERO Chinese/CJK characters anywhere on canvas: pure geometric animation, single-call g.tex(), sparse English labels.
//   2) ZERO jitter: 100% locked 2D camera, zero idle sine oscillation; all cues settle cleanly for 60-frame static-shimmer = 0.
//   3) Minimalist pure geometry: zero PPT headers, zero bottom banners, zero g.glass(), zero bilingualAnchor().
//   4) Question #1 (s14_tightness_condition_question) keeps (960, 831) completely clear for the post-voice 180f gold arc.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ARBITRARY_Q,
  ARBITRARY_Q_ALT,
  COORD_ASCENT_SEGS,
  DIFFUSION_SEEDS,
  EM_ASCENT_LOCAL,
  EM_ASCENT_MAIN,
  EXACT_POSTERIOR_Q,
  JOINT_P_XZ,
  MARGINAL_P_X,
  PER_POINT_POSTERIORS,
  elboCurve,
  elboSurface3D,
  initialVariationalQ,
  sampleSurfaceSeg3D,
  targetPosteriorDensity,
  trueLogLik,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE compliant, zero idle wobble)
// ---------------------------------------------------------------------------

function drawUnderlineBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  a: number,
  t = 1,
  glow = 8,
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  const xm = (x0 + x1) * 0.5;
  const hw = (x1 - x0) * 0.5 * u;
  const pts: Point[] = [
    [xm - hw, y - 8],
    [xm - hw + 8, y],
    [xm - 8, y],
    [xm, y + 9],
    [xm + 8, y],
    [xm + hw - 8, y],
    [xm + hw, y - 8],
  ];
  g.path(pts, color, 2.4, a, false, false, glow);
}

function drawFilledAreaBetween(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  fnTop: (x: number) => number,
  fnBot: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  fillAlpha: number,
  a: number,
  steps = 72,
): void {
  if (a <= 0.005 || fillAlpha <= 0.005) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    pts.push([ax.px(xv), ax.py(fnTop(xv))]);
  }
  for (let i = steps; i >= 0; i--) {
    const xv = mix(xMin, xMax, i / steps);
    pts.push([ax.px(xv), ax.py(fnBot(xv))]);
  }
  g.poly(pts, {fill: color, a, fillAlpha, main: false});
}

// ===========================================================================
// s11 · s11_single_point_simplification (2827f, stable [1318, 2403])
// ===========================================================================
const S11_MINI_AX = createAxes2D({
  x0: 1290,
  y0: 665,
  x1: 1735,
  y1: 390,
  xRange: [0.5, 9.5],
  yRange: [-3.4, -0.4],
});

function s11SinglePointSimplification(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wFull = onAt(b, 30, 80); // done @ 110 << 1318
  const tFocusSingle = onAt(b, 710, 72); // "examining a single data point x"
  const tDropI = onAt(b, 1020, 64); // "Dropping the superscript i"
  const wSingleEq = onAt(b, 1100, 84); // done @ 1184 << 1318
  const tIidSum = onAt(b, 1820, 72); // "full log-likelihood is simply the sum"
  const tMiniBound = onAt(b, 2190, 72); // "valid tight lower bound for one example x"
  const tSumBack = onAt(b, 2420, 84); // "summing those bounds across i=1..n" (after 2403, settles @ 2504)

  const outerA = intro * mix(1, mix(0.22, 0.78, tSumBack), tFocusSingle);

  // Top full-dataset equation
  g.tex(
    `\\ell(\\theta) \\;=\\; \\sum_{i=1}^{n} \\log p\\!\\left(\\textcolor{${P.cyan}}{x^{(i)}};\\,\\theta\\right)`,
    960,
    112,
    40,
    'formula',
    {a: intro * mix(1, mix(0.32, 0.96, tIidSum), tFocusSingle), write: wFull},
  );

  // Horizontal chain of n glowing i.i.d. data tokens across the upper stage
  const railY = 248;
  const tokenXs = [210, 420, 630, 960, 1290, 1500, 1710];
  const tokenTex = ['x^{(1)}', 'x^{(2)}', 'x^{(3)}', 'x^{(i)}', 'x^{(i+1)}', '\\dots', 'x^{(n)}'];

  g.line([170, railY, 1750, railY], P.axis, 1.8, outerA * 0.65, false, true);

  safeText(g, 'i.i.d. Examples', 180, 176, 22, 'anchor', {
    color: P.gloss,
    a: outerA * 0.9,
    align: 'left',
  });

  tokenXs.forEach((tx, idx) => {
    const isCenter = idx === 3;
    const isEllipsis = idx === 5;
    if (isEllipsis) {
      g.tex('\\cdots', tx, railY, 34, 'formula', {color: P.gloss, a: outerA});
      return;
    }
    const ta = isCenter ? intro : outerA;
    const col = isCenter ? P.cyan : P.blue;
    drawRing(g, tx, railY, isCenter ? 24 : 20, col, {
      st: isCenter ? 2.6 : 1.8,
      a: ta * 0.85,
      glow: isCenter ? 12 : 4,
      main: true,
    });
    drawGlowDot(g, tx, railY, isCenter ? 10 : 7.5, col, {a: ta, glow: isCenter ? 12 : 6, main: true});
    if (!isCenter) {
      g.tex(tokenTex[idx], tx, railY + 46, 24, 'formula', {color: P.lightCyan, a: outerA * 0.92});
    } else {
      // Center token label dims once detached downward
      g.tex('x^{(i)}', tx, railY + 46, 24, 'formula', {
        color: P.cyan,
        a: intro * (1 - tFocusSingle * 0.85),
      });
    }
  });

  // Zoom ribbon detaching central example x downward into deep focus
  const focusCx = 960;
  const focusCy = 496;
  if (tFocusSingle > 0.005) {
    g.zoomRibbon([focusCx - 24, focusCx + 24, railY + 26], [focusCx - 96, focusCx + 96, focusCy - 90], P.cyan, {
      fill2: P.blue,
      line: P.cyan,
      st: 1.8,
      a: tFocusSingle * 0.72,
      fillAlpha: 0.22,
      t: tFocusSingle,
      main: true,
      glow: 8,
    });

    // Radiant focal orb with latent-sum concentric halo representing \sum_z p(x, z; \theta)
    const orbR = mix(22, 68, tFocusSingle);
    drawRing(g, focusCx, focusCy, orbR + 26, P.gold, {
      st: 1.8,
      a: tFocusSingle * 0.55,
      glow: 8,
      main: true,
    });
    drawRing(g, focusCx, focusCy, orbR, P.cyan, {
      st: 3.2,
      a: tFocusSingle * 0.95,
      glow: 14,
      main: true,
    });
    drawRing(g, focusCx, focusCy, orbR * 0.56, P.blue, {
      st: 1.6,
      a: tFocusSingle * 0.55,
      glow: 6,
    });

    // 3 latent z nodes resting cleanly on the outer gold orbit
    const zAngles = [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.5];
    zAngles.forEach((ang, k) => {
      const zx = focusCx + Math.cos(ang) * (orbR + 26);
      const zy = focusCy + Math.sin(ang) * (orbR + 26);
      drawGlowDot(g, zx, zy, 6.5 * tFocusSingle, P.gold, {a: tFocusSingle * 0.95, glow: 10});
      g.tex(`z_${k + 1}`, zx + Math.cos(ang) * 26, zy + Math.sin(ang) * 24, 21, 'formula', {
        color: P.gold,
        a: tFocusSingle * 0.88,
      });
    });

    // Superscript drop via strict phaseSwap (0 overlap)
    const [aWithI, aNoI] = phaseSwap(tDropI);
    if (aWithI > 0.005) {
      g.tex('x^{(i)}', focusCx, focusCy - 2, 34, 'formula', {color: P.white, a: tFocusSingle * aWithI});
    }
    if (aNoI > 0.005) {
      g.tex('x', focusCx, focusCy - 2, 38, 'formula', {color: P.white, a: tFocusSingle * aNoI});
      texWithGloss(g, 'Single Point', 'x', focusCx - 210, focusCy, 24, {
        texSize: 28,
        align: 'right',
        glossColor: P.lightCyan,
        texColor: P.cyan,
        a: tFocusSingle * aNoI * 0.95,
      });
    }
  }

  // Single-point marginalization equation below focal orb
  if (wSingleEq > 0.005) {
    g.tex(
      `\\log p\\!\\left(\\textcolor{${P.cyan}}{x};\\,\\theta\\right) \\;=\\; \\log \\sum_{\\textcolor{${P.gold}}{z}} p\\!\\left(\\textcolor{${P.cyan}}{x},\\,\\textcolor{${P.gold}}{z};\\,\\theta\\right)`,
      960,
      746,
      44,
      'formula',
      {a: onAt(b, 1085, 30), write: wSingleEq, glow: 6},
    );
  }

  // Right preview of tight single-point surrogate \mathcal{L}_t(\theta)
  if (tMiniBound > 0.005) {
    drawAxes2D(g, S11_MINI_AX, {a: tMiniBound * 0.85, gridAlpha: 0.1, main: true});
    drawCurve2D(g, S11_MINI_AX, trueLogLik, {
      color: P.cyan,
      st: 3.0,
      a: tMiniBound * 0.95,
      t: tMiniBound,
      glow: 10,
      main: true,
    });
    const th0 = 4.2;
    drawCurve2D(g, S11_MINI_AX, th => elboCurve(th, th0, 0, 0.28), {
      color: P.green,
      st: 2.8,
      a: tMiniBound * 0.95,
      t: tMiniBound,
      glow: 10,
      main: true,
    });
    drawGlowDot(g, S11_MINI_AX.px(th0), S11_MINI_AX.py(trueLogLik(th0)), 6.5, P.gold, {
      a: tMiniBound,
      glow: 12,
    });
    g.tex('\\mathcal{L}_t(\\theta)', 1520, 412, 26, 'formula', {color: P.green, a: tMiniBound * 0.95});
  }

  // Graceful summation arcs sweeping back from single-point bound up to all n tokens
  if (tSumBack > 0.005) {
    [0, 1, 2, 4, 6].forEach(idx => {
      const tx = tokenXs[idx];
      g.bezier(
        [focusCx, focusCy - 95],
        [mix(focusCx, tx, 0.35), 375],
        [mix(focusCx, tx, 0.72), 340],
        [tx, railY + 26],
        P.gold,
        {st: 1.8, a: tSumBack * 0.55, t: tSumBack, arrow: true, glow: 6, main: true},
      );
    });
  }
}

// ===========================================================================
// s12 · s12_q_reweighting_trick (2920f, stable [1372, 2482])
// ===========================================================================
const S12_LEFT_AX = createAxes2D({
  x0: 170,
  y0: 710,
  x1: 830,
  y1: 390,
  xRange: [0.3, 5.7],
  yRange: [0, 0.20],
});

const S12_RIGHT_AX = createAxes2D({
  x0: 1090,
  y0: 710,
  x1: 1750,
  y1: 390,
  xRange: [0.3, 5.7],
  yRange: [0, 0.32],
});

function s12QReweightingTrick(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wEq1 = onAt(b, 30, 72); // done @ 102 << 1372
  const tBarsP = onAt(b, 90, 72); // joint p(x, z; theta) bars
  const tBarsQ = onAt(b, 870, 84); // "Pick any probability distribution Q"
  const tSumOne = onAt(b, 1230, 84); // "nonnegative and sums to one", done @ 1314 << 1372
  const tSwap12 = onAt(b, 1675, 76); // "multiply and divide by Q(z)"
  const wEq2 = onAt(b, 1720, 80); // done @ 1800
  const tMulOne = onAt(b, 1960, 52) * offAt(b, 2170, 48); // "Q(z)/Q(z) is just one"
  const tSwap23 = onAt(b, 2240, 76); // "transforms the raw sum into an expectation"
  const wEq3 = onAt(b, 2295, 86); // done @ 2381 << 2482
  const tFulcrum = onAt(b, 2360, 84); // settles @ 2444 << 2482

  // Upper flagship derivation morphing smoothly via strict phaseSwap (0 overlap)
  const [a1, a2Raw] = phaseSwap(tSwap12);
  const [a2Keep, a3] = phaseSwap(tSwap23);
  const a2 = a2Raw * a2Keep;

  const eqY = 178;
  if (a1 > 0.005) {
    g.tex(
      `\\log p(x;\\,\\theta) \\;=\\; \\log \\sum_{z} \\textcolor{${P.cyan}}{p(x,\\,z;\\,\\theta)}`,
      960,
      eqY,
      46,
      'formula',
      {a: intro * a1, write: wEq1},
    );
  }
  if (a2 > 0.005) {
    g.tex(
      `\\log p(x;\\,\\theta) \\;=\\; \\log \\sum_{z} \\textcolor{${P.gold}}{Q(z)}\\,\\frac{\\textcolor{${P.cyan}}{p(x,\\,z;\\,\\theta)}}{\\textcolor{${P.gold}}{Q(z)}}`,
      960,
      eqY,
      46,
      'formula',
      {a: a2, write: wEq2, glow: 6},
    );
    if (tMulOne > 0.005) {
      g.tex(`\\frac{Q(z)}{Q(z)} = 1`, 1120, 86, 26, 'formula', {
        color: P.gold,
        a: a2 * tMulOne * 0.96,
      });
      g.bezier([1045, 114], [1070, 126], [1090, 128], [1115, 138], P.gold, {
        st: 2.0,
        a: a2 * tMulOne * 0.8,
        arrow: true,
        glow: 6,
      });
    }
  }
  if (a3 > 0.005) {
    g.tex(
      `\\log p(x;\\,\\theta) \\;=\\; \\log\\,\\mathbb{E}_{z \\sim \\textcolor{${P.gold}}{Q}}\\!\\left[\\frac{\\textcolor{${P.cyan}}{p(x,\\,z;\\,\\theta)}}{\\textcolor{${P.gold}}{Q(z)}}\\right]`,
      960,
      eqY,
      46,
      'formula',
      {a: a3, write: wEq3, glow: 8},
    );
    safeText(g, 'Expectation Form', 960, 274, 24, 'anchor', {
      color: P.gold,
      a: a3 * 0.94,
      weight: 700,
    });
  }

  // Left: Joint density bars p(x, z; \theta)
  drawAxes2D(g, S12_LEFT_AX, {
    a: intro * 0.9,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [],
    xFmt: v => `z=${v}`,
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`p(x,\\,z;\\,\\theta)`, 500, 352, 30, 'formula', {color: P.cyan, a: intro * 0.96});
  JOINT_P_XZ.forEach((val, idx) => {
    const cx = S12_LEFT_AX.px(idx + 1);
    const barW = 62;
    const barH = (S12_LEFT_AX.y0 - S12_LEFT_AX.py(val)) * ease((tBarsP - idx * 0.08) / 0.55);
    if (barH > 1) {
      g.gradRect([cx - barW * 0.5, S12_LEFT_AX.y0 - barH, barW, barH], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.5,
        a: intro * 0.92,
        glow: 6,
        main: true,
      });
    }
  });

  // Right: Luminous gold probability distribution Q(z)
  const rightA = intro * mix(0.28, 0.96, tBarsQ);
  drawAxes2D(g, S12_RIGHT_AX, {
    a: rightA,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [],
    xFmt: v => `z=${v}`,
    gridAlpha: 0.1,
    axisColor: P.gold,
    main: true,
  });
  texWithGloss(g, 'Reweighting', 'Q(z)', 1420, 352, 24, {
    texSize: 30,
    glossColor: P.gloss,
    texColor: P.gold,
    a: rightA,
  });
  ARBITRARY_Q.forEach((val, idx) => {
    const cx = S12_RIGHT_AX.px(idx + 1);
    const barW = 62;
    const grow = ease((tBarsQ - idx * 0.08) / 0.55);
    const barH = (S12_RIGHT_AX.y0 - S12_RIGHT_AX.py(val)) * grow;
    if (barH > 1) {
      g.gradRect([cx - barW * 0.5, S12_RIGHT_AX.y0 - barH, barW, barH], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 1.6,
        a: rightA,
        glow: 8,
        main: true,
      });
      g.text(val.toFixed(2), cx, S12_RIGHT_AX.y0 - barH - 22, 20, 'number', {
        color: P.gold,
        a: grow * 0.9,
      });
    }
  });

  // Unit-sum normalization gauge beneath Q(z)
  if (tSumOne > 0.005) {
    const gx = 1130;
    const gy = 788;
    const gw = 580;
    g.rect([gx, gy, gw, 16], P.axis, 1.4, tSumOne * 0.85, false);
    let accX = gx;
    ARBITRARY_Q.forEach((val, idx) => {
      const segW = gw * val * tSumOne;
      const col = idx % 2 === 0 ? P.gold : P.orange;
      if (segW > 0.5) {
        g.data([accX, gy + 1, Math.max(0.5, segW - 2), 14], col, tSumOne * 0.9, 6);
      }
      accX += segW;
    });
    g.tex(`\\sum_{z} Q(z) = 1`, 1420, 834, 26, 'formula', {color: P.gold, a: tSumOne * 0.96});
  }

  // Luminous bridge connecting joint p(x,z) and Q(z) when reweighting kicks in
  if (tSwap12 > 0.005) {
    g.zoomRibbon([842, 842, 540], [1076, 1076, 540], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 2.0,
      a: tSwap12 * 0.72,
      fillAlpha: 0.2,
      t: tSwap12,
      main: true,
    });
    g.bezier([842, 540], [920, 495], [1000, 495], [1074, 540], P.gold, {
      st: 2.6,
      a: tSwap12 * 0.9,
      t: tSwap12,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\frac{p}{Q}`, 960, 548, 28, 'formula', {color: P.lightCyan, a: tSwap12 * 0.95});
  }

  // Expectation fulcrum beam under left bars in final phase
  if (tFulcrum > 0.005) {
    const fx = 500;
    const fy = 796;
    g.line([210, fy, 790, fy], P.gold, 2.8, tFulcrum * 0.92, false, true, false, 8);
    g.poly(
      [
        [fx, fy + 2],
        [fx - 20, fy + 34],
        [fx + 20, fy + 34],
      ],
      {fill: P.gold, line: P.gold, st: 1.6, a: tFulcrum * 0.92, fillAlpha: 0.35, glow: 8, main: true},
    );
    g.tex(`\\mathbb{E}_{z \\sim Q}`, fx, fy + 56, 26, 'formula', {color: P.gold, a: tFulcrum * 0.96});
  }
}

// ===========================================================================
// s13 · s13_jensen_yields_elbo (2581f, stable [1204, 2194])
// ===========================================================================
const S13_LOG_AX = createAxes2D({
  x0: 135,
  y0: 720,
  x1: 715,
  y1: 215,
  xRange: [0.3, 6.4],
  yRange: [-1.1, 2.05],
});

function s13JensenYieldsElbo(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wLine1 = onAt(b, 30, 80); // done @ 110 << 1204
  const tConcave = onAt(b, 520, 84); // "strictly concave logarithm"
  const tJensen = onAt(b, 770, 76); // "unlocks Jensen's inequality"
  const tPushLog = onAt(b, 920, 84); // "Pushing natural logarithm inside flips ="
  const wLine2 = onAt(b, 960, 100); // done @ 1060 << 1204
  const tExpand = onAt(b, 1470, 72); // "explicit sum"
  const wLine3 = onAt(b, 1550, 110); // done @ 1660 << 2194
  const tElboTag = onAt(b, 2240, 84); // "Evidence Lower Bound, or ELBO" (settles @ 2324)

  // --- Left: Concave log(u) geometry & Jensen secant chord ---
  drawAxes2D(g, S13_LOG_AX, {
    a: intro * 0.9,
    xTicks: [1, 3, 5],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, S13_LOG_AX, u => Math.log(u), {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.96,
    t: Math.max(intro, tConcave),
    glow: 12,
    main: true,
  });
  g.tex(`f(u) = \\log u`, 495, 224, 28, 'formula', {color: P.cyan, a: intro * 0.94});

  const u1 = 1.05;
  const u2 = 5.35;
  const lam = 0.45;
  const uMean = (1 - lam) * u1 + lam * u2;
  const y1 = Math.log(u1);
  const y2 = Math.log(u2);
  const yChord = (1 - lam) * y1 + lam * y2;
  const yCurve = Math.log(uMean);

  if (tConcave > 0.005) {
    // Secant chord underneath concave log(u)
    const p1x = S13_LOG_AX.px(u1);
    const p1y = S13_LOG_AX.py(y1);
    const p2x = S13_LOG_AX.px(u2);
    const p2y = S13_LOG_AX.py(y2);
    g.line([p1x, p1y, mix(p1x, p2x, tConcave), mix(p1y, p2y, tConcave)], P.gold, 2.6, tConcave * 0.92, false, true, true, 8);
    drawGlowDot(g, p1x, p1y, 7, P.gold, {a: tConcave, glow: 10});
    drawGlowDot(g, p2x, p2y, 7, P.gold, {a: tConcave, glow: 10});
  }

  if (tJensen > 0.005) {
    const mx = S13_LOG_AX.px(uMean);
    const syTop = S13_LOG_AX.py(yCurve);
    const syBot = S13_LOG_AX.py(yChord);
    g.line([mx, S13_LOG_AX.y0, mx, syTop], P.axis, 1.6, tJensen * 0.65, false, false, true);
    // Vertical Jensen gap
    g.line([mx, syBot, mx, mix(syBot, syTop, tJensen)], P.green, 3.6, tJensen * 0.96, true, true, false, 12);
    drawGlowDot(g, mx, syTop, 8, P.cyan, {a: tJensen, glow: 14, main: true});
    drawGlowDot(g, mx, syBot, 8, P.gold, {a: tJensen, glow: 12, main: true});
    g.tex(`\\log\\,\\mathbb{E}[U]`, mx - 24, syTop - 32, 24, 'formula', {
      color: P.cyan,
      a: tJensen * 0.96,
      align: 'right',
    });
    g.tex(`\\mathbb{E}[\\log U]`, mx + 24, syBot + 24, 24, 'formula', {
      color: P.gold,
      a: tJensen * 0.96,
      align: 'left',
    });
    safeText(g, 'Jensen Step', 425, 782, 24, 'anchor', {
      color: P.gold,
      a: tJensen * 0.95,
      weight: 700,
    });
  }

  // --- Right: 3-Step Symbolic Choreography into the Flagship ELBO ---
  const rx = 1320;
  // Line 1: Expectation inside log
  g.tex(
    `\\log p(x;\\,\\theta) \\;=\\; \\textcolor{${P.cyan}}{\\log}\\,\\mathbb{E}_{z \\sim \\textcolor{${P.gold}}{Q}}\\!\\left[\\frac{p(x,\\,z;\\,\\theta)}{\\textcolor{${P.gold}}{Q(z)}}\\right]`,
    rx,
    225,
    38,
    'formula',
    {a: intro * mix(1, 0.58, tExpand), write: wLine1},
  );

  // Curved gold arrow showing log gliding past E and = flipping to >=
  if (tPushLog > 0.005) {
    g.bezier([1240, 272], [1195, 326], [1225, 362], [1278, 392], P.gold, {
      st: 2.8,
      a: tPushLog * 0.92,
      t: tPushLog,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\text{concave } \\log`, 1175, 336, 22, 'formula', {
      color: P.gold,
      a: tPushLog * 0.9,
      align: 'right',
    });
  }

  // Line 2: Log pushed inside expectation, = becomes >=
  if (wLine2 > 0.005) {
    g.tex(
      `\\log p(x;\\,\\theta) \\;\\textcolor{${P.gold}}{\\ge}\\; \\mathbb{E}_{z \\sim \\textcolor{${P.gold}}{Q}}\\!\\left[\\textcolor{${P.cyan}}{\\log}\\,\\frac{p(x,\\,z;\\,\\theta)}{\\textcolor{${P.gold}}{Q(z)}}\\right]`,
      rx,
      432,
      38,
      'formula',
      {a: onAt(b, 940, 30) * mix(1, 0.68, tElboTag), write: wLine2, glow: 6},
    );
  }

  // Expansion guide arrow into flagship ELBO
  if (tExpand > 0.005) {
    g.line([1320, 488, 1320, mix(488, 568, tExpand)], P.green, 2.6, tExpand * 0.9, true, true, false, 8);
  }

  // Line 3: Flagship ELBO Equation with subtle emerald luminous highlight bar
  if (wLine3 > 0.005) {
    const eqA = onAt(b, 1525, 32);
    g.gradRect([818, 588, 1004, 124], P.green, P.blue, {
      dir: 'x',
      line: P.green,
      st: 1.6,
      a: eqA * mix(0.22, 0.34, tElboTag),
      glow: 10,
      main: true,
    });
    g.tex(
      `\\log p(x;\\,\\theta) \\;\\textcolor{${P.gold}}{\\ge}\\; \\sum_{z} \\textcolor{${P.gold}}{Q(z)} \\log \\frac{p(x,\\,z;\\,\\theta)}{\\textcolor{${P.gold}}{Q(z)}} \\;\\equiv\\; \\textcolor{${P.green}}{\\mathrm{ELBO}(x;\\,Q,\\,\\theta)}`,
      1320,
      650,
      33,
      'formula',
      {a: eqA, write: wLine3, glow: 8},
    );
  }

  if (tElboTag > 0.005) {
    drawUnderlineBrace(g, 1105, 1795, 734, P.green, tElboTag * 0.95, tElboTag, 10);
    safeText(g, 'ELBO', 1450, 774, 30, 'anchor', {
      color: P.green,
      a: tElboTag * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s14 · s14_tightness_condition_question (QUESTION #1, 2404f + 180f hold, stable [1120, 2043])
// Strictly keeps (960, 831) / y=770..890 CLEAR for the post-voice 180f gold countdown ring!
// ===========================================================================
const S14_AX = createAxes2D({
  x0: 135,
  y0: 660,
  x1: 1120,
  y1: 155,
  xRange: [0.4, 9.6],
  yRange: [-3.5, -0.35],
});

const S14_Q_AX = createAxes2D({
  x0: 1240,
  y0: 660,
  x1: 1815,
  y1: 350,
  xRange: [0.3, 5.7],
  yRange: [0, 0.42],
});

function s14TightnessConditionQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBounds = onAt(b, 180, 90); // "For every valid Q, ELBO sits safely underneath"
  const tGap = onAt(b, 870, 90); // "arbitrary choice of Q could leave a huge vertical gap"
  const tNoGuar = onAt(b, 1260, 76); // "no guarantee maximizing raises true log-likelihood"
  const wRatio = onAt(b, 1620, 96); // "strict equality condition", done @ 1716 << 2043
  const tTarget = onAt(b, 1875, 84); // "touch log p tightly", done @ 1959 << 2043
  const wPrompt = onAt(b, 2065, 90); // after 2043, settles @ 2155 << 2404

  const th0 = 4.25;
  const yTrue0 = trueLogLik(th0);
  const gapLoose = 1.08;
  const gapMid = 0.56;

  // --- Left: True log p(x; theta) and family of candidate ELBO curves ---
  drawAxes2D(g, S14_AX, {
    a: intro * 0.92,
    xTicks: [2, 4.25, 7],
    yTicks: [],
    xFmt: v => (Math.abs(v - 4.25) < 0.1 ? '' : String(v)),
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`\\theta`, S14_AX.x1 + 32, S14_AX.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`\\theta^{(t)}`, S14_AX.px(th0), S14_AX.y0 + 30, 26, 'formula', {color: P.gold, a: intro * 0.96});

  // True log-likelihood curve
  drawCurve2D(g, S14_AX, trueLogLik, {
    color: P.cyan,
    st: 3.8,
    a: intro * 0.98,
    t: intro,
    glow: 12,
    main: true,
  });
  g.tex(`\\log p(x;\\,\\theta)`, 910, 178, 30, 'formula', {color: P.cyan, a: intro * 0.96});

  // Candidate loose lower-bound curves
  if (tBounds > 0.005) {
    drawCurve2D(g, S14_AX, th => elboCurve(th, th0, gapMid, 0.20), {
      color: P.purple,
      st: 2.6,
      a: tBounds * mix(0.82, 0.45, tGap),
      t: tBounds,
      glow: 6,
      main: true,
    });
    drawCurve2D(g, S14_AX, th => elboCurve(th, th0, gapLoose, 0.16), {
      color: P.blue,
      st: 3.0,
      a: tBounds * 0.92,
      t: tBounds,
      glow: 8,
      main: true,
    });
    g.tex(`\\mathrm{ELBO}(x;\\,Q_{\\text{arb}},\\,\\theta)`, 355, 614, 24, 'formula', {
      color: P.lightCyan,
      a: tBounds * 0.92,
      align: 'left',
    });
  }

  // Vertical probe at \theta^{(t)} and dramatic coral Tightness Gap
  const sx0 = S14_AX.px(th0);
  const syTrue = S14_AX.py(yTrue0);
  const syLoose = S14_AX.py(elboCurve(th0, th0, gapLoose, 0.16));

  g.line([sx0, S14_AX.y0, sx0, syTrue], P.axis, 1.8, intro * 0.72, false, false, true);

  if (tGap > 0.005) {
    const gapTop = mix(syLoose, syTrue, tGap);
    g.line([sx0, syLoose, sx0, gapTop], P.coral, 4.4, tGap * 0.98, false, true, false, 14);
    // Crisp bracket end-caps
    g.line([sx0 - 12, syLoose, sx0 + 12, syLoose], P.coral, 2.6, tGap * 0.95);
    g.line([sx0 - 12, gapTop, sx0 + 12, gapTop], P.coral, 2.6, tGap * 0.95);
    drawGlowDot(g, sx0, syLoose, 7, P.coral, {a: tGap, glow: 10});
    safeText(g, 'Tightness Gap', sx0 - 24, (syLoose + syTrue) * 0.5 - 6, 24, 'anchor', {
      color: P.coral,
      a: tGap * 0.96,
      align: 'right',
      weight: 700,
    });
  }

  // Illustrate that maximizing loose bound still leaves peak below true log p(theta^(t))
  if (tNoGuar > 0.005) {
    const thLoosePeak = 5.45;
    const yLoosePeak = elboCurve(thLoosePeak, th0, gapLoose, 0.16);
    const spx = S14_AX.px(thLoosePeak);
    const spy = S14_AX.py(yLoosePeak);
    g.line([sx0, syTrue, mix(sx0, spx + 40, tNoGuar), syTrue], P.gold, 1.6, tNoGuar * 0.55, false, false, true);
    drawGlowDot(g, spx, spy, 7, P.orange, {a: tNoGuar * 0.95, glow: 10});
    g.line([spx, spy, spx, mix(spy, syTrue, tNoGuar)], P.orange, 2.2, tNoGuar * 0.85, false, false, true);
  }

  // Dashed gold target tight bound kissing \log p(x; \theta^{(t)})
  if (tTarget > 0.005) {
    drawCurve2D(g, S14_AX, th => elboCurve(th, th0, 0, 0.25), {
      color: P.gold,
      st: 3.4,
      a: tTarget * 0.95,
      t: tTarget,
      dashed: true,
      glow: 12,
      main: true,
    });
    drawRing(g, sx0, syTrue, 16, P.gold, {st: 3.0, a: tTarget * 0.98, glow: 14, main: true});
  }
  drawGlowDot(g, sx0, syTrue, 8, P.gold, {a: intro, glow: 14, main: true});

  // --- Right: Candidate Q(z) histogram + Jensen constancy clue ---
  drawAxes2D(g, S14_Q_AX, {
    a: intro * 0.9,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [],
    xFmt: v => `z=${v}`,
    gridAlpha: 0.1,
    main: true,
  });
  texWithGloss(g, 'Optimal', 'Q(z)', 1528, 326, 24, {
    texSize: 28,
    glossColor: P.gold,
    texColor: P.gold,
    a: intro * 0.95,
  });

  // Smooth deterministic morph from ARBITRARY_Q -> ARBITRARY_Q_ALT (settles @ 1120)
  const qMorph = onAt(b, 560, 480);
  ARBITRARY_Q.forEach((v0, idx) => {
    const val = mix(v0, ARBITRARY_Q_ALT[idx], qMorph);
    const cx = S14_Q_AX.px(idx + 1);
    const barW = 54;
    const barH = S14_Q_AX.y0 - S14_Q_AX.py(val);
    g.gradRect([cx - barW * 0.5, S14_Q_AX.y0 - barH, barW, barH], P.blue, P.purple, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.4,
      a: intro * mix(0.88, 0.45, tTarget),
      main: true,
    });
    // Interrogative dashed-gold target slots at optimal heights (revealed without giving away exact formula)
    if (tTarget > 0.005) {
      const thH = S14_Q_AX.y0 - S14_Q_AX.py(EXACT_POSTERIOR_Q[idx]);
      g.rect([cx - barW * 0.5, S14_Q_AX.y0 - thH, barW, thH], P.gold, 2.2, tTarget * 0.92, true, true, 8);
    }
  });

  // Ratio constancy clue above right plot
  if (wRatio > 0.005) {
    g.tex(
      `\\frac{p(x,\\,z;\\,\\theta)}{\\textcolor{${P.gold}}{Q(z)}} \\;=\\; \\textcolor{${P.gold}}{?}`,
      1528,
      206,
      40,
      'formula',
      {a: onAt(b, 1605, 30), write: wRatio, glow: 8},
    );
  }

  // Centered Socratic question equation cleanly ABOVE the countdown ring (y = 736 << 795)
  if (wPrompt > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{Q^*(z)} \\;=\\; \\textcolor{${P.gold}}{?}`,
      960,
      736,
      42,
      'question',
      {a: onAt(b, 2050, 30), write: wPrompt, glow: 10},
    );
  }
}

// ===========================================================================
// s15 · s15_posterior_makes_bound_tight (2368f, stable [1096, 2013])
// ===========================================================================
const S15_RATIO_AX = createAxes2D({
  x0: 120,
  y0: 410,
  x1: 930,
  y1: 158,
  xRange: [0.3, 5.7],
  yRange: [0, 0.92],
});

const S15_CURVE_AX = createAxes2D({
  x0: 120,
  y0: 785,
  x1: 930,
  y1: 495,
  xRange: [0.5, 9.5],
  yRange: [-3.5, -0.35],
});

function s15PosteriorMakesBoundTight(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFlatten = onAt(b, 580, 120); // ratio p(x,z)/Q(z) flattens to constant c = p(x; theta)
  const wStep1 = onAt(b, 600, 84); // done @ 684 << 1096
  const wStep2 = onAt(b, 955, 80); // done @ 1035 << 1096
  const tNorm = onAt(b, 1300, 72); // normalizing constant p(x; theta)
  const tLift = onAt(b, 1665, 110); // ELBO lifts to kiss log p(x; theta) tightly, done @ 1775 << 2013
  const wStep3 = onAt(b, 1665, 90); // done @ 1755 << 2013
  const wStep4 = onAt(b, 2025, 96); // after 2013, done @ 2121
  const tCancel = onAt(b, 2125, 64); // cancels posterior inside log, settles @ 2189

  // --- Left Upper: Ratio bars p(x,z; theta) / Q(z) flattening to constant c ---
  drawAxes2D(g, S15_RATIO_AX, {
    a: intro * 0.9,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [],
    xFmt: v => `z=${v}`,
    gridAlpha: 0.1,
    main: true,
  });
  safeText(g, 'Constant Ratio', 525, 120, 24, 'anchor', {
    color: P.gold,
    a: intro * mix(0.45, 0.98, tFlatten),
    weight: 700,
  });

  const cY = S15_RATIO_AX.py(MARGINAL_P_X);
  g.line([S15_RATIO_AX.x0, cY, S15_RATIO_AX.x1, cY], P.gold, 2.2, intro * mix(0.42, 0.96, tFlatten), false, true, true, 8);
  g.tex(`c = p(x;\\,\\theta)`, S15_RATIO_AX.x1 - 12, cY - 26, 24, 'formula', {
    color: P.gold,
    a: intro * mix(0.4, 0.98, tFlatten),
    align: 'right',
  });

  const [coralA, greenA] = crossfade(tFlatten);
  JOINT_P_XZ.forEach((pxz, idx) => {
    const rStart = pxz / ARBITRARY_Q[idx];
    const rCur = mix(rStart, MARGINAL_P_X, tFlatten);
    const cx = S15_RATIO_AX.px(idx + 1);
    const barW = 72;
    const barH = S15_RATIO_AX.y0 - S15_RATIO_AX.py(rCur);
    if (coralA > 0.005) {
      g.gradRect([cx - barW * 0.5, S15_RATIO_AX.y0 - barH, barW, barH], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 1.5,
        a: intro * coralA * 0.9,
        main: true,
      });
    }
    if (greenA > 0.005) {
      g.gradRect([cx - barW * 0.5, S15_RATIO_AX.y0 - barH, barW, barH], P.blue, P.green, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: intro * greenA * 0.95,
        glow: 8,
        main: true,
      });
    }
  });

  // --- Left Lower: ELBO rises smoothly until kissing log p(x; theta^(t)) with zero gap ---
  drawAxes2D(g, S15_CURVE_AX, {
    a: intro * 0.9,
    xTicks: [2, 4.25, 7],
    yTicks: [],
    xFmt: v => (Math.abs(v - 4.25) < 0.1 ? '' : String(v)),
    gridAlpha: 0.1,
    main: true,
  });
  const th0 = 4.25;
  const curGap = mix(1.02, 0, tLift);
  drawCurve2D(g, S15_CURVE_AX, trueLogLik, {
    color: P.cyan,
    st: 3.4,
    a: intro * 0.96,
    glow: 10,
    main: true,
  });

  const [looseColA, tightColA] = crossfade(tLift);
  if (looseColA > 0.005) {
    drawCurve2D(g, S15_CURVE_AX, th => elboCurve(th, th0, curGap, 0.22), {
      color: P.coral,
      st: 3.0,
      a: intro * looseColA * 0.92,
      main: true,
    });
  }
  if (tightColA > 0.005) {
    drawCurve2D(g, S15_CURVE_AX, th => elboCurve(th, th0, curGap, 0.22), {
      color: P.green,
      st: 3.4,
      a: intro * tightColA * 0.98,
      glow: 12,
      main: true,
    });
  }

  const sx0 = S15_CURVE_AX.px(th0);
  const syTrue = S15_CURVE_AX.py(trueLogLik(th0));
  const syCur = S15_CURVE_AX.py(elboCurve(th0, th0, curGap, 0.22));
  g.line([sx0, S15_CURVE_AX.y0, sx0, syTrue], P.axis, 1.5, intro * 0.65, false, false, true);
  if (curGap > 0.02) {
    g.line([sx0, syCur, sx0, syTrue], P.coral, 3.6, intro * looseColA * 0.95);
  }
  if (tLift > 0.05) {
    drawRing(g, sx0, syTrue, 14, P.gold, {st: 2.8, a: tLift * 0.98, glow: 14, main: true});
  }
  drawGlowDot(g, sx0, syTrue, 7.5, P.gold, {a: intro, glow: 12, main: true});
  g.tex(`\\theta^{(t)}`, sx0, S15_CURVE_AX.y0 + 28, 24, 'formula', {color: P.gold, a: intro * 0.95});
  g.tex(`\\text{gap} = 0`, sx0, syTrue + 66, 24, 'formula', {
    color: P.green,
    a: tLift * 0.96,
    align: 'center',
  });

  // --- Right: Clean 4-Step Algebraic Verification ---
  const rx = 1430;
  g.line([1018, 150, 1018, 800], P.axis, 1.6, intro * 0.55, false, true);

  if (wStep1 > 0.005) {
    const a1 = onAt(b, 585, 28);
    g.tex(`\\frac{p(x,\\,z;\\,\\theta)}{\\textcolor{${P.gold}}{Q(z)}} \\;=\\; c`, rx, 204, 38, 'formula', {
      a: a1,
      write: wStep1,
    });
    g.line([1120, 272, 1740, 272], P.axis, 1.4, a1 * 0.45, false, true);
  }
  if (wStep2 > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{Q(z)} \\;\\propto\\; p(x,\\,z;\\,\\theta)`,
      rx,
      344,
      38,
      'formula',
      {a: onAt(b, 940, 28), write: wStep2},
    );
  }
  if (tNorm > 0.005) {
    g.tex(
      `\\sum_{z} Q(z) = 1 \\;\\Longrightarrow\\; c = \\sum_{z} p(x,\\,z;\\,\\theta) = p(x;\\,\\theta)`,
      rx,
      444,
      25,
      'formula',
      {color: P.gloss, a: tNorm * 0.92},
    );
  }
  if (wStep3 > 0.005) {
    const a3 = onAt(b, 1650, 30);
    g.gradRect([1055, 514, 755, 114], P.green, P.blue, {
      dir: 'x',
      line: P.green,
      st: 1.6,
      a: a3 * 0.28,
      glow: 10,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.gold}}{Q(z)} \\;=\\; \\frac{p(x,\\,z;\\,\\theta)}{p(x;\\,\\theta)} \\;=\\; \\textcolor{${P.green}}{p(z \\mid x;\\,\\theta)}`,
      rx,
      570,
      35,
      'formula',
      {a: a3, write: wStep3, glow: 8},
    );
    safeText(g, 'Exact Posterior', 1795, 494, 22, 'anchor', {
      color: P.green,
      a: a3 * 0.96,
      align: 'right',
      weight: 700,
    });
  }
  if (wStep4 > 0.005) {
    const a4 = onAt(b, 2018, 28);
    g.tex(
      `\\sum_{z} Q(z)\\log\\frac{p(z \\mid x;\\,\\theta)\\,p(x;\\,\\theta)}{p(z \\mid x;\\,\\theta)} \\;=\\; \\textcolor{${P.cyan}}{\\log p(x;\\,\\theta)}`,
      rx,
      742,
      29,
      'formula',
      {a: a4, write: wStep4, glow: 6},
    );
    if (tCancel > 0.005) {
      // Crisp coral cancellation slashes over matching p(z|x;theta) factors
      g.line([1316, 730, mix(1316, 1424, tCancel), mix(730, 706, tCancel)], P.coral, 2.4, tCancel * 0.92, false, false, false, 6);
      g.line([1356, 780, mix(1356, 1466, tCancel), mix(780, 756, tCancel)], P.coral, 2.4, tCancel * 0.92, false, false, false, 6);
    }
  }
}

// ===========================================================================
// s16 · s16_summing_over_dataset (2699f, stable [1252, 2294])
// ===========================================================================
function s16SummingOverDataset(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tRestore = onAt(b, 30, 96); // "restore the index i across all n examples"
  const tSharedQ = onAt(b, 540, 84); // initial uniform/shared Q silhouette
  const tRejectShared = onAt(b, 1055, 68) * offAt(b, 1265, 48); // "do not pick one single Q"
  const tCustomize = onAt(b, 1280, 140); // "every example x^(i) receives its own Q_i"
  const tRibbons = onAt(b, 1815, 110); // "Summing term-by-term across i=1..n"
  const wFinalEq = onAt(b, 2135, 108); // done @ 2243 << 2294

  const colXs = [260, 610, 960, 1310, 1660];
  const labels = ['x^{(1)}', 'x^{(2)}', 'x^{(3)}', 'x^{(4)}', 'x^{(n)}'];
  const qSubs = ['1', '2', '3', '4', 'n'];
  const barCols = [P.cyan, P.gold, P.green];

  texWithGloss(g, 'Per-Point', 'Q_i', 960, 72, 24, {
    texSize: 28,
    align: 'center',
    glossColor: P.gloss,
    texColor: P.gold,
    a: intro * mix(0.45, 0.98, tCustomize),
  });

  // Subtle horizontal shared-Q link that flashes coral-crossed when narration rejects single shared Q
  if (tSharedQ > 0.005) {
    const linkA = tSharedQ * (1 - tCustomize * 0.92);
    if (linkA > 0.005) {
      g.line([colXs[0], 392, colXs[4], 392], P.axis, 1.8, linkA * 0.65, false, false, true);
    }
    if (tRejectShared > 0.005) {
      g.line([925, 362, 995, 422], P.coral, 3.6, tRejectShared * 0.95, false, false, false, 8);
      g.line([995, 362, 925, 422], P.coral, 3.6, tRejectShared * 0.95, false, false, false, 8);
    }
  }

  // Five distinct data columns with per-point customized posterior histograms Q_i(z^(i))
  colXs.forEach((cx, idx) => {
    const distFromMid = Math.abs(idx - 2);
    const colReveal = ease((tRestore - distFromMid * 0.14) / 0.55);
    if (colReveal <= 0.005) return;

    // Data point orb x^(i)
    const orbY = 172;
    drawRing(g, cx, orbY, 24, P.cyan, {st: 2.4, a: colReveal * 0.9, glow: 10, main: true});
    drawGlowDot(g, cx, orbY, 9, P.cyan, {a: colReveal, glow: 12, main: true});
    g.tex(labels[idx], cx, orbY - 46, 26, 'formula', {color: P.lightCyan, a: colReveal * 0.95});

    // Connector stem down to Q_i histogram
    g.line([cx, orbY + 26, cx, 295], P.axis, 1.6, colReveal * 0.72, true);

    // Mini 3-bar posterior histogram Q_i(z^(i))
    const baseY = 532;
    const maxH = 198;
    const barW = 36;
    const gap = 12;
    const startX = cx - (3 * barW + 2 * gap) * 0.5;
    g.line([startX - 14, baseY, startX + 3 * barW + 2 * gap + 14, baseY], P.gloss, 1.8, colReveal * 0.85, false, true);

    const target = PER_POINT_POSTERIORS[idx];
    for (let k = 0; k < 3; k++) {
      const pVal = mix(0.33, target[k], tCustomize);
      const bh = maxH * pVal * Math.max(colReveal * 0.4, tSharedQ);
      const bx = startX + k * (barW + gap);
      if (bh > 1) {
        g.gradRect([bx, baseY - bh, barW, bh], barCols[k], P.lightCyan, {
          dir: 'y',
          line: barCols[k],
          st: 1.4,
          a: colReveal * 0.92,
          glow: 6,
          main: true,
        });
      }
    }

    // Q_i label beneath each mini posterior
    g.tex(`Q_{${qSubs[idx]}}`, cx, baseY + 34, 26, 'formula', {
      color: P.gold,
      a: colReveal * mix(0.55, 0.98, tCustomize),
    });

    // Summation zoomRibbon flowing downward into dataset ELBO collector
    if (tRibbons > 0.005) {
      const ribT = ease((tRibbons - idx * 0.08) / 0.62);
      const dstX0 = mix(520, 1340, idx / 5);
      const dstX1 = mix(520, 1340, (idx + 0.85) / 5);
      g.zoomRibbon([cx - 58, cx + 58, baseY + 56], [dstX0, dstX1, 650], P.green, {
        fill2: P.cyan,
        line: P.green,
        st: 1.6,
        a: ribT * 0.68,
        fillAlpha: 0.22,
        t: ribT,
        main: true,
        glow: 6,
      });
    }
  });

  // Luminous dataset collector bar + flagship summed inequality
  if (tRibbons > 0.005) {
    g.gradRect([460, 650, 1000, 14], P.cyan, P.green, {
      dir: 'x',
      line: P.green,
      st: 1.4,
      a: tRibbons * 0.92,
      glow: 12,
      main: true,
    });
  }

  if (wFinalEq > 0.005) {
    const eqA = onAt(b, 2120, 32);
    g.tex(`\\ell(\\theta) \\;=\\; \\sum_{i=1}^{n} \\log p\\!\\left(x^{(i)};\\,\\theta\\right) \\;\\textcolor{${P.gold}}{\\ge}\\; \\sum_{i=1}^{n} \\textcolor{${P.green}}{\\mathrm{ELBO}\\!\\left(x^{(i)};\\,\\textcolor{${P.gold}}{Q_i},\\,\\theta\\right)}`, 960, 746, 40, 'formula', {a: eqA, write: wFinalEq, glow: 8});
    safeText(g, 'Dataset ELBO', 1765, 822, 24, 'anchor', {
      color: P.green,
      a: eqA * 0.95,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s17 · s17_monotonic_convergence_proof (2730f, stable [1264, 2320])
// ===========================================================================
const S17_AX = createAxes2D({
  x0: 1055,
  y0: 632,
  x1: 1810,
  y1: 155,
  xRange: [0, 6.4],
  yRange: [0, 7.2],
});

function s17MonotonicConvergenceProof(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wR1 = onAt(b, 450, 96); // E-step tightness, done @ 546 << 1264
  const wR2 = onAt(b, 1340, 96); // M-step ascent, after 1264, done @ 1436
  const wR3 = onAt(b, 1900, 96); // Lower bound, done @ 1996
  const wMaster = onAt(b, 2120, 110); // Full 3-step chain, done @ 2230 << 2320
  const tAscent = onAt(b, 520, 1780); // monotonic step climb synced across proof
  const tTol = onAt(b, 2420, 80); // stopping tolerance band \Delta \ell < \epsilon
  const tLocal = onAt(b, 2530, 96); // local optimum second curve (settles @ 2626)

  // --- Left Half: Clean 3-Line Proof Staircase ---
  const spineX = 112;
  g.line([spineX, 175, spineX, 625], P.axis, 2.0, intro * 0.65, false, true);

  const rows: {
    y: number;
    tag: string;
    col: string;
    tex: string;
    a: number;
    w: number;
  }[] = [
    {
      y: 220,
      tag: 'E-Step Tightness',
      col: P.gold,
      tex: `\\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t)}\\right) \\;=\\; \\textcolor{${P.cyan}}{\\ell(\\theta^{(t)})}`,
      a: onAt(b, 435, 30),
      w: wR1,
    },
    {
      y: 392,
      tag: 'M-Step Ascent',
      col: P.green,
      tex: `\\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t+1)}\\right) \\;\\textcolor{${P.green}}{\\ge}\\; \\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t)}\\right)`,
      a: onAt(b, 1325, 30),
      w: wR2,
    },
    {
      y: 564,
      tag: 'Lower Bound',
      col: P.cyan,
      tex: `\\textcolor{${P.cyan}}{\\ell(\\theta^{(t+1)})} \\;\\textcolor{${P.gold}}{\\ge}\\; \\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t+1)}\\right)`,
      a: onAt(b, 1885, 30),
      w: wR3,
    },
  ];

  rows.forEach(r => {
    if (r.a <= 0.005) return;
    drawGlowDot(g, spineX, r.y, 9, r.col, {a: r.a, glow: 12, main: true});
    safeText(g, r.tag, spineX + 28, r.y - 46, 22, 'anchor', {
      color: r.col,
      a: r.a * 0.94,
      align: 'left',
      weight: 700,
    });
    g.tex(r.tex, spineX + 28, r.y + 4, 30, 'formula', {
      a: r.a,
      align: 'left',
      write: r.w,
      glow: 4,
    });
  });

  // --- Right Half: Monotonic Staircase Plot + Tolerance Band + Local Optimum ---
  drawAxes2D(g, S17_AX, {
    a: intro * 0.92,
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    yTicks: [],
    xFmt: v => `t=${v}`,
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`\\ell(\\theta^{(t)})`, S17_AX.x0 + 22, S17_AX.y1 + 8, 28, 'formula', {
    color: P.cyan,
    a: intro * 0.96,
    align: 'left',
  });
  safeText(g, 'Monotonic Ascent', 1435, 118, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.96,
    weight: 700,
  });

  // Smooth step-by-step monotonic climb across iterations t = 0..6
  const totalSteps = EM_ASCENT_MAIN.length - 1;
  const prog = tAscent * totalSteps;
  const fullPts: Point[] = [[S17_AX.px(0), S17_AX.py(EM_ASCENT_MAIN[0])]];
  for (let k = 0; k < totalSteps; k++) {
    const segT = clamp(prog - k);
    if (segT <= 0.001) break;
    const x0 = S17_AX.px(k);
    const y0 = S17_AX.py(EM_ASCENT_MAIN[k]);
    const x1 = S17_AX.px(k + 1);
    const y1 = S17_AX.py(EM_ASCENT_MAIN[k + 1]);
    // Step staircase: vertical rise then horizontal step
    const vT = ease(segT / 0.55);
    const hT = ease((segT - 0.55) / 0.45);
    const cy = mix(y0, y1, vT);
    const cx = mix(x0, x1, hT);
    g.line([x0, y0, x0, cy], P.green, 2.2, intro * 0.72, false, false, true);
    if (hT > 0.01) {
      g.line([x0, y1, cx, y1], P.gold, 2.0, intro * 0.65, false, false, true);
    }
    fullPts.push([mix(x0, x1, segT), mix(y0, y1, ease(segT))]);
  }
  if (fullPts.length >= 2) {
    g.path(fullPts, P.cyan, 3.6, intro * 0.98, true, false, 12);
  }
  EM_ASCENT_MAIN.forEach((yv, idx) => {
    const dotA = ease((prog - idx + 0.35) / 0.35);
    if (dotA > 0.005) {
      drawGlowDot(g, S17_AX.px(idx), S17_AX.py(yv), 7, P.gold, {a: intro * dotA, glow: 12, main: true});
    }
  });

  // Stopping tolerance band \Delta \ell < \epsilon
  if (tTol > 0.005) {
    const yHi = S17_AX.py(6.52);
    const yLo = S17_AX.py(6.10);
    g.gradRect([S17_AX.x0 + 8, yHi, S17_AX.x1 - S17_AX.x0 - 8, yLo - yHi], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      a: tTol * 0.28,
      main: false,
    });
    g.tex(`\\Delta\\ell < \\epsilon`, S17_AX.x1 - 16, yHi - 24, 24, 'formula', {
      color: P.green,
      a: tTol * 0.96,
      align: 'right',
    });
  }

  // Secondary initialization converging to a distinct local optimum
  if (tLocal > 0.005) {
    const localPts: Point[] = [];
    const lProg = tLocal * (EM_ASCENT_LOCAL.length - 1);
    for (let i = 0; i < EM_ASCENT_LOCAL.length; i++) {
      if (i <= lProg) {
        localPts.push([S17_AX.px(i), S17_AX.py(EM_ASCENT_LOCAL[i])]);
      } else if (i - 1 < lProg) {
        const f = lProg - (i - 1);
        localPts.push([
          S17_AX.px(i - 1 + f),
          S17_AX.py(mix(EM_ASCENT_LOCAL[i - 1], EM_ASCENT_LOCAL[i], f)),
        ]);
      }
    }
    if (localPts.length >= 2) {
      g.path(localPts, P.purple, 3.0, tLocal * 0.92, true, true, 8);
    }
    const endIdx = EM_ASCENT_LOCAL.length - 1;
    if (tLocal > 0.85) {
      const ea = ease((tLocal - 0.85) / 0.15);
      drawGlowDot(g, S17_AX.px(endIdx), S17_AX.py(EM_ASCENT_LOCAL[endIdx]), 7, P.purple, {a: ea, glow: 10});
      safeText(g, 'Local Optimum', S17_AX.px(endIdx) - 18, S17_AX.py(EM_ASCENT_LOCAL[endIdx]) + 34, 22, 'anchor', {
        color: P.purple,
        a: ea * 0.96,
        align: 'right',
        weight: 700,
      });
    }
  }

  // Bottom full-width master inequality chain (zero crowding, bold 3B1B finale)
  if (wMaster > 0.005) {
    const ma = onAt(b, 2105, 32);
    g.gradRect([120, 718, 1680, 96], P.cyan, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: ma * 0.22,
      glow: 8,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.cyan}}{\\ell(\\theta^{(t+1)})} \\;\\textcolor{${P.gold}}{\\ge}\\; \\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t+1)}\\right) \\;\\textcolor{${P.green}}{\\ge}\\; \\mathrm{ELBO}\\!\\left(Q^{(t)},\\,\\theta^{(t)}\\right) \\;=\\; \\textcolor{${P.cyan}}{\\ell(\\theta^{(t)})}`,
      960,
      766,
      36,
      'formula',
      {a: ma, write: wMaster, glow: 8},
    );
  }
}

// ===========================================================================
// s18 · s18_kl_divergence_gap_identity (2744f, stable [1270, 2332])
// ===========================================================================
const S18_DIST_AX = createAxes2D({
  x0: 930,
  y0: 740,
  x1: 1800,
  y1: 310,
  xRange: [-3.0, 3.0],
  yRange: [0, 1.15],
});

function s18KlDivergenceGapIdentity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wBayes = onAt(b, 610, 96); // done @ 706 << 1270
  const tSwapEq = onAt(b, 1365, 80); // "Splitting the logarithm produces Eq. (11.17)"
  const wEq1117 = onAt(b, 1425, 110); // done @ 1535 << 2332
  const tKlHighlight = onAt(b, 2060, 72); // "KL divergence is always nonnegative"
  const tCloseGap = onAt(b, 2440, 180); // "maximizing ELBO over Q closes vertical gap down to zero", settles @ 2620

  // --- Top Flagship Identity via strict phaseSwap ---
  const [aBayes, aId] = phaseSwap(tSwapEq);
  if (aBayes > 0.005) {
    g.tex(
      `\\log\\frac{p(x,\\,z;\\,\\theta)}{Q(z)} \\;=\\; \\textcolor{${P.cyan}}{\\log p(x;\\,\\theta)} \\;-\\; \\textcolor{${P.coral}}{\\log\\frac{Q(z)}{p(z \\mid x;\\,\\theta)}}`,
      960,
      142,
      40,
      'formula',
      {a: onAt(b, 590, 30) * aBayes, write: wBayes},
    );
  }
  if (aId > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\mathrm{ELBO}(x;\\,Q,\\,\\theta)} \\;=\\; \\textcolor{${P.cyan}}{\\log p(x;\\,\\theta)} \\;-\\; \\textcolor{${P.coral}}{D_{\\mathrm{KL}}\\!\\left(Q \\,\\Vert\\, p_{z \\mid x}\\right)}`,
      960,
      142,
      42,
      'formula',
      {a: aId, write: wEq1117, glow: 8},
    );
  }

  // --- Left: Signature Vertical Decomposition Column ---
  const colX = 330;
  const colW = 196;
  const colTop = 310;
  const colBot = 740;
  const colH = colBot - colTop; // 430px

  // Outer cyan column outline representing full \log p(x; \theta)
  g.rect([colX - 8, colTop - 8, colW + 16, colH + 16], P.cyan, 2.4, intro * 0.92, true, false, 10);
  g.tex(`\\log p(x;\\,\\theta)`, colX + colW * 0.5, colTop - 40, 28, 'formula', {
    color: P.cyan,
    a: intro * 0.96,
  });

  // Stacked emerald ELBO (bottom) + coral KL gap (top), collapsing KL -> 0 cleanly
  const klFrac = mix(0.38, 0.0, tCloseGap);
  const klH = colH * klFrac;
  const elboH = colH - klH;

  if (elboH > 1) {
    g.gradRect([colX, colBot - elboH, colW, elboH], P.blue, P.green, {
      dir: 'y',
      line: P.green,
      st: 2.0,
      a: intro * 0.94,
      glow: 10,
      main: true,
    });
    g.tex(`\\mathrm{ELBO}`, colX + colW * 0.5, colBot - elboH * 0.5, 30, 'formula', {
      color: P.white,
      a: intro * 0.98,
    });
  }

  if (klH > 2) {
    g.gradRect([colX, colTop, colW, klH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.0,
      a: intro * 0.92,
      glow: mix(8, 16, tKlHighlight),
      main: true,
    });
    if (klH > 46) {
      g.tex(`D_{\\mathrm{KL}}`, colX + colW * 0.5, colTop + klH * 0.5, 28, 'formula', {
        color: P.white,
        a: intro * clamp((klH - 46) / 36),
      });
    }
  }

  // Crisp right-side callout bracket + live D_KL numeric readout
  const brX = colX + colW + 36;
  const klVal = (0.84 * (1 - tCloseGap)).toFixed(2);
  if (klH > 6) {
    g.line([brX, colTop, brX, colTop + klH], P.coral, 2.6, intro * 0.92);
    g.line([brX - 10, colTop, brX + 10, colTop], P.coral, 2.2, intro * 0.92);
    g.line([brX - 10, colTop + klH, brX + 10, colTop + klH], P.coral, 2.2, intro * 0.92);
  }
  safeText(g, 'Exact Gap', brX + 22, colTop + 42, 24, 'anchor', {
    color: tCloseGap > 0.92 ? P.green : P.coral,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });
  g.tex(
    `D_{\\mathrm{KL}} = ${klVal}`,
    brX + 22,
    colTop + 88,
    28,
    'formula',
    {color: tCloseGap > 0.92 ? P.green : P.coral, a: intro * 0.96, align: 'left'},
  );
  // Strict phaseSwap at y=796 so coral D_KL>=0 vanishes completely BEFORE emerald D_KL=0 appears!
  const [klPosA, klZeroA] = phaseSwap(ease((tCloseGap - 0.52) / 0.44));
  if (tKlHighlight * klPosA > 0.005) {
    g.tex(`D_{\\mathrm{KL}}(Q \\,\\Vert\\, p_{z \\mid x}) \\ge 0`, colX + colW * 0.5, 796, 26, 'formula', {
      color: P.coral,
      a: tKlHighlight * klPosA * 0.95,
    });
  }
  if (klZeroA > 0.005) {
    g.tex(`Q = p_{z \\mid x} \\;\\Longrightarrow\\; D_{\\mathrm{KL}} = 0`, colX + colW * 0.5, 796, 26, 'formula', {
      color: P.green,
      a: klZeroA * 0.98,
    });
  }

  // --- Right: Synchronized Continuous Distribution Morph (Q -> p_{z|x}) ---
  drawAxes2D(g, S18_DIST_AX, {
    a: intro * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`z`, S18_DIST_AX.x1 + 28, S18_DIST_AX.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  safeText(g, 'KL Divergence', 1365, 272, 24, 'anchor', {
    color: P.coral,
    a: intro * mix(0.95, 0.45, tCloseGap),
    weight: 700,
  });

  const curQ = (z: number) => mix(initialVariationalQ(z), targetPosteriorDensity(z), tCloseGap);

  // Translucent coral area between Q(z) and p(z|x; theta) shrinking to zero!
  const gapAreaA = intro * (1 - tCloseGap) * 0.92;
  if (gapAreaA > 0.005) {
    drawFilledAreaBetween(
      g,
      S18_DIST_AX,
      z => Math.max(targetPosteriorDensity(z), curQ(z)),
      z => Math.min(targetPosteriorDensity(z), curQ(z)),
      -2.9,
      2.9,
      P.coral,
      0.34,
      gapAreaA,
    );
  }

  // Target posterior p(z|x; theta)
  drawCurve2D(g, S18_DIST_AX, targetPosteriorDensity, {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.98,
    glow: 12,
    main: true,
  });
  g.tex(`p(z \\mid x;\\,\\theta)`, 1555, 344, 28, 'formula', {color: P.cyan, a: intro * 0.96});

  // Variational Q(z) smoothly crossfading from gold -> emerald as it locks onto posterior
  const [qGoldA, qGreenA] = crossfade(ease((tCloseGap - 0.65) / 0.35));
  if (qGoldA > 0.005) {
    drawCurve2D(g, S18_DIST_AX, curQ, {
      color: P.gold,
      st: 3.4,
      a: intro * qGoldA * 0.98,
      glow: 12,
      main: true,
    });
  }
  if (qGreenA > 0.005) {
    drawCurve2D(g, S18_DIST_AX, curQ, {
      color: P.green,
      st: 3.8,
      a: intro * qGreenA * 0.98,
      glow: 14,
      main: true,
    });
  }
  g.tex(
    `Q(z)`,
    mix(1180, 1555, tCloseGap),
    mix(418, 392, tCloseGap),
    28,
    'formula',
    {color: tCloseGap > 0.8 ? P.green : P.gold, a: intro * 0.96},
  );
}

// ===========================================================================
// s19 · s19_elbo_reconstruction_vs_prior (2608f, stable [1210, 2217])
// Signature 3D ELBO(Q, theta) concave bowl flanked by Reconstruction & Prior schematics!
// ===========================================================================
const S19_PRIOR_AX = createAxes2D({
  x0: 1460,
  y0: 620,
  x1: 1810,
  y1: 380,
  xRange: [-2.6, 2.6],
  yRange: [0, 1.1],
});

function s19ElboReconstructionVsPrior(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wEq1115 = onAt(b, 550, 115); // Eq. (11.15), done @ 665 << 1210
  const tRecon = onAt(b, 1230, 84); // "rewards models that explain or reconstruct"
  const tPrior = onAt(b, 1620, 84); // "regularizes Q toward prior"
  const tOrbit = onAt(b, 1890, 240); // deterministic gentle 3D camera settle before 2217!
  const tZigzag = onAt(b, 2240, 270); // E-step & M-step coordinate-ascent climb, settles @ 2510 << 2608

  // --- Top Flagship Eq. (11.15) ---
  g.tex(`\\mathrm{ELBO}(x;\\,Q,\\,\\theta) \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}_{z \\sim Q}\\!\\left[\\log p(x \\mid z;\\,\\theta)\\right]} \\;-\\; \\textcolor{${P.coral}}{D_{\\mathrm{KL}}\\!\\left(Q \\,\\Vert\\, p_z\\right)}`, 960, 118, 40, 'formula', {a: onAt(b, 480, 40), write: wEq1115, glow: 6});

  // Clean under-term braces & sparse labels precisely aligned under cyan and coral terms
  if (tRecon > 0.005) {
    drawUnderlineBrace(g, 822, 1166, 168, P.cyan, tRecon * 0.94, tRecon, 8);
    safeText(g, 'Data Likelihood', 994, 206, 23, 'anchor', {
      color: P.cyan,
      a: tRecon * 0.96,
      weight: 700,
    });
  }
  if (tPrior > 0.005) {
    drawUnderlineBrace(g, 1228, 1446, 168, P.coral, tPrior * 0.94, tPrior, 8);
    safeText(g, 'Prior Regularizer', 1337, 206, 23, 'anchor', {
      color: P.coral,
      a: tPrior * 0.96,
      weight: 700,
    });
  }

  // --- Left Flank: Reconstruction schematic (z -> p(x|z; theta) -> x) ---
  const leftA = intro * mix(0.42, 0.98, tRecon);
  const zNodeX = 160;
  const xNodeX = 410;
  const flankY = 505;
  drawRing(g, zNodeX, flankY, 34, P.gold, {st: 2.4, a: leftA, glow: mix(4, 12, tRecon), main: true});
  g.tex(`z`, zNodeX, flankY, 28, 'formula', {color: P.gold, a: leftA});
  g.bezier([zNodeX + 38, flankY - 26], [245, flankY - 72], [325, flankY - 72], [xNodeX - 42, flankY - 26], P.cyan, {
    st: 2.6,
    a: leftA,
    arrow: true,
    glow: mix(4, 12, tRecon),
    main: true,
  });
  g.bezier([zNodeX + 38, flankY + 26], [245, flankY + 72], [325, flankY + 72], [xNodeX - 42, flankY + 26], P.lightCyan, {
    st: 2.0,
    a: leftA * 0.72,
    arrow: true,
    main: true,
  });
  drawRing(g, xNodeX, flankY, 40, P.cyan, {st: 2.8, a: leftA, glow: mix(6, 14, tRecon), main: true});
  g.tex(`x`, xNodeX, flankY, 30, 'formula', {color: P.cyan, a: leftA});
  g.tex(`p(x \\mid z;\\,\\theta)`, 285, flankY - 96, 24, 'formula', {color: P.cyan, a: leftA});
  safeText(g, 'Reconstruct', 285, flankY + 106, 22, 'anchor', {
    color: P.lightCyan,
    a: leftA,
    weight: 700,
  });

  // --- Right Flank: Prior Regularization schematic (Q(z) pulled toward p_z) ---
  const rightA = intro * mix(0.42, 0.98, tPrior);
  drawAxes2D(g, S19_PRIOR_AX, {a: rightA * 0.85, gridAlpha: 0.08, main: true});
  drawCurve2D(g, S19_PRIOR_AX, z => 0.92 * Math.exp(-(z * z) / 1.1), {
    color: P.coral,
    st: 2.8,
    a: rightA,
    glow: mix(4, 12, tPrior),
    main: true,
  });
  const qShift = mix(1.05, 0.32, tPrior);
  drawCurve2D(g, S19_PRIOR_AX, z => 0.88 * Math.exp(-((z - qShift) ** 2) / 0.72), {
    color: P.gold,
    st: 2.8,
    a: rightA,
    glow: mix(4, 10, tPrior),
    main: true,
  });
  g.line([S19_PRIOR_AX.px(qShift), 440, S19_PRIOR_AX.px(0.15), 440], P.coral, 2.2, rightA * 0.9, true);
  g.tex(`p_z`, S19_PRIOR_AX.px(-0.65), 394, 24, 'formula', {color: P.coral, a: rightA});
  g.tex(`Q`, S19_PRIOR_AX.px(qShift + 0.55), 414, 24, 'formula', {color: P.gold, a: rightA});
  safeText(g, 'Prior Pull', 1635, 658, 22, 'anchor', {
    color: P.coral,
    a: rightA,
    weight: 700,
  });

  // --- Centerpiece 3D Concave Bowl of ELBO(Q, \theta) via cinema3d.ts ---
  // Deterministic camera yaw settles cleanly to -0.58 well before stableFrame 2217 & end!
  const cam = makeCam3D({
    yaw: mix(-0.82, -0.58, tOrbit),
    pitch: mix(0.45, 0.49, tOrbit),
    dist: 7.4,
    cx: 960,
    cy: 530,
    scale: 840,
    target: [0, 0, 0.95],
    lightDir: [0.45, -0.52, 0.72],
  });

  // Base floor grid (Q, \theta)
  drawGrid3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.75, 1.75],
    z: 0,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.34,
    borderAlpha: intro * 0.72,
    main: true,
  });

  // 3D orthogonal axes for Q, \theta, and ELBO
  drawAxes3D(g, cam, {
    xRange: [-1.75, 1.9],
    yRange: [-1.75, 1.9],
    zRange: [0, 2.2],
    origin: [-1.75, -1.75, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    st: 2.2,
    main: true,
  });

  // Axis mathematical labels projected cleanly in 3D space
  const pAxisQ = cam.project([2.1, -1.75, 0]);
  const pAxisTh = cam.project([-1.75, 2.1, 0]);
  const pAxisElbo = cam.project([-1.75, -1.75, 2.32]);
  if (pAxisQ.visible) g.tex(`Q`, pAxisQ.x, Math.min(840, pAxisQ.y), 30, 'formula', {color: P.gold, a: intro * 0.96});
  if (pAxisTh.visible) g.tex(`\\theta`, pAxisTh.x, Math.min(840, pAxisTh.y), 30, 'formula', {color: P.cyan, a: intro * 0.96});
  if (pAxisElbo.visible) {
    g.tex(`\\mathrm{ELBO}(Q,\\,\\theta)`, pAxisElbo.x - 18, Math.max(265, pAxisElbo.y - 26), 26, 'formula', {
      color: P.green,
      a: intro * 0.96,
      align: 'right',
    });
  }

  // Translucent shaded concave 3D ELBO bowl
  drawSurface3D(g, cam, elboSurface3D, [-1.72, 1.72], [-1.72, 1.72], {
    nu: 20,
    nv: 20,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.62,
    shadeStrength: 0.52,
    yMaxScreen: 860,
    main: true,
  });

  // Summit beacon at (0.35, 0.40)
  const summit3: Vec3 = [0.35, 0.40, elboSurface3D(0.35, 0.40) + 0.05];
  const summit2 = cam.project(summit3);
  if (summit2.visible) {
    drawRing(g, summit2.x, summit2.y, 13, P.green, {st: 2.6, a: intro * 0.95, glow: 12});
    drawGlowDot(g, summit2.x, summit2.y, 6, P.white, {a: intro, glow: 12});
  }

  // Alternating axis-aligned coordinate-ascent zigzag (Gold = E-Step along Q, Cyan = M-Step along \theta)
  if (tZigzag > 0.005) {
    const nSegs = COORD_ASCENT_SEGS.length;
    const totalProg = tZigzag * nSegs;

    COORD_ASCENT_SEGS.forEach((seg, idx) => {
      const segT = clamp(totalProg - idx);
      if (segT <= 0.004) return;
      const col = seg.kind === 'E' ? P.gold : P.cyan;

      // Floor projection shadow zigzag so axis-alignment is visually unmistakable
      const f0 = cam.project([seg.from[0], seg.from[1], 0.01]);
      const f1 = cam.project([
        mix(seg.from[0], seg.to[0], segT),
        mix(seg.from[1], seg.to[1], segT),
        0.01,
      ]);
      if (f0.visible && f1.visible) {
        g.line([f0.x, f0.y, f1.x, f1.y], col, 2.0, 0.55, false, false, true);
      }

      // Surface path segment
      const pts3 = sampleSurfaceSeg3D(seg.from, seg.to, segT, 18, 0.05);
      drawCurve3D(g, cam, pts3, col, {st: 4.0, a: 0.98, glow: 14, main: true});

      // Vertical drop-line at segment start
      if (idx === 0 || segT > 0.98) {
        const pt = idx === 0 ? seg.from : seg.to;
        const pTop = cam.project([pt[0], pt[1], elboSurface3D(pt[0], pt[1]) + 0.04]);
        const pBot = cam.project([pt[0], pt[1], 0.01]);
        if (pTop.visible && pBot.visible) {
          g.line([pTop.x, pTop.y, pBot.x, pBot.y], P.axis, 1.2, 0.45, false, false, true);
          drawGlowDot(g, pTop.x, pTop.y, 5.5, col, {a: 0.96, glow: 10});
        }
      }
    });

    // Sparse legend in lower corners (y = 786 << 890)
    safeText(g, 'E-Step: max over Q', 180, 784, 23, 'anchor', {
      color: P.gold,
      a: tZigzag * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'M-Step: max over params', 180, 822, 23, 'anchor', {
      color: P.cyan,
      a: ease((tZigzag - 0.18) / 0.35) * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Coordinate Ascent', 1740, 796, 25, 'anchor', {
      color: P.green,
      a: tZigzag * 0.96,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s20 · s20_latent_assumptions_and_diffusion (2349f, stable [1084, 1997])
// ===========================================================================
function s20LatentAssumptionsAndDiffusion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBelief = onAt(b, 600, 84); // "algorithm's current belief over clusters"
  const tSplit60 = onAt(b, 1055, 76); // "sixty-forty or fifty-fifty split"
  const tSplit85 = onAt(b, 1190, 76); // "refined each round"
  const tFact = onAt(b, 1480, 84); // "structured latent factorization p(x, z; theta)"
  const wFact = onAt(b, 1500, 96); // done @ 1596 << 1997
  const tGmm = onAt(b, 1820, 76); // branch 1: GMM
  const tVi = onAt(b, 1940, 76); // branch 2: Variational Inference
  const tDiff = onAt(b, 2120, 110); // branch 3: Diffusion Models (settles @ 2230 << 2349)

  // --- Left Half: Unobserved Latent Belief Evolution (Q_i) ---
  const lx = 435;
  safeText(g, 'Latent Beliefs', lx, 118, 26, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.96,
    weight: 700,
  });

  // Two soft cluster rings surrounding an unlabeled point x^(i)
  const c1x = 295;
  const c2x = 575;
  const cy = 292;
  drawRing(g, c1x, cy, 88, P.cyan, {st: 2.2, a: intro * 0.72, glow: 8, main: true});
  drawRing(g, c2x, cy, 88, P.gold, {st: 2.2, a: intro * 0.72, glow: 8, main: true});
  g.tex(`z = 1`, c1x - 28, cy - 112, 24, 'formula', {color: P.cyan, a: intro * 0.92});
  g.tex(`z = 2`, c2x + 28, cy - 112, 24, 'formula', {color: P.gold, a: intro * 0.92});

  // Glowing unlabeled example sitting in overlap zone, pulled subtly by belief
  const ptX = mix(lx, c1x + 56, tSplit85 * 0.55);
  g.line([c1x, cy, ptX, cy], P.cyan, 2.0, intro * 0.65, false, false, true);
  g.line([c2x, cy, ptX, cy], P.gold, 2.0, intro * 0.65, false, false, true);
  drawGlowDot(g, ptX, cy, 12, P.white, {a: intro, glow: 14, main: true});
  g.tex(`x^{(i)}`, ptX, cy - 52, 28, 'formula', {color: P.white, a: intro * 0.98});

  // Three stacked belief split bars showing iterative refinement: 50/50 -> 60/40 -> 85/15
  const barX = 160;
  const barW = 550;
  const barH = 44;
  const splits: {y: number; p1: number; tag: string; a: number}[] = [
    {y: 472, p1: 0.50, tag: '50% / 50%', a: Math.max(intro * 0.5, tBelief)},
    {y: 576, p1: 0.60, tag: '60% / 40%', a: tSplit60},
    {y: 680, p1: 0.85, tag: '85% / 15%', a: tSplit85},
  ];
  splits.forEach((sp, idx) => {
    if (sp.a <= 0.005) return;
    const w1 = barW * sp.p1 * sp.a;
    const w2 = barW * (1 - sp.p1) * sp.a;
    if (w1 > 1) {
      g.gradRect([barX, sp.y, w1, barH], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 1.5,
        a: sp.a * 0.92,
        glow: idx === 2 ? 10 : 4,
        main: true,
      });
    }
    if (w2 > 1) {
      g.gradRect([barX + w1, sp.y, w2, barH], P.orange, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 1.5,
        a: sp.a * 0.92,
        main: true,
      });
    }
    g.text(sp.tag, barX + barW * 0.5, sp.y - 24, 21, 'number', {
      color: idx === 2 ? P.white : P.gloss,
      a: sp.a * 0.94,
      weight: idx === 2 ? 700 : 400,
    });
  });

  texWithGloss(g, 'Refined Posterior', 'Q_i(z)', lx, 776, 22, {
    texSize: 26,
    glossColor: P.gloss,
    texColor: P.gold,
    a: tBelief * 0.94,
  });

  // Clean vertical separator between Left Q1 and Right Q2
  g.line([822, 140, 822, 790], P.axis, 1.5, intro * 0.45, false, true);

  // --- Right Half: Latent Factorization Core -> GMM / Variational Inference / Diffusion ELBO ---
  const coreX = 1045;
  const coreY = 475;
  const coreA = Math.max(intro * 0.35, tFact);
  drawRing(g, coreX, coreY, 82, P.green, {st: 2.8, a: coreA * 0.92, glow: 14, main: true});
  drawRing(g, coreX, coreY, 102, P.cyan, {st: 1.5, a: coreA * 0.48, glow: 8});
  g.tex(`\\mathrm{ELBO}`, coreX, coreY - 14, 30, 'formula', {color: P.green, a: coreA * 0.98});
  if (wFact > 0.005) {
    g.tex(`p(x,\\,z;\\,\\theta)`, coreX, coreY + 28, 25, 'formula', {
      color: P.lightCyan,
      a: tFact * 0.96,
      write: wFact,
    });
  }

  // Three luminous branches radiating rightward
  const branches: {
    y: number;
    label: string;
    col: string;
    t: number;
    kind: 'gmm' | 'vi' | 'diff';
  }[] = [
    {y: 220, label: 'GMM', col: P.cyan, t: tGmm, kind: 'gmm'},
    {y: 475, label: 'Variational Inference', col: P.green, t: tVi, kind: 'vi'},
    {y: 720, label: 'Diffusion Models', col: P.gold, t: tDiff, kind: 'diff'},
  ];

  const iconX = 1480;
  branches.forEach(br => {
    if (br.t <= 0.005) return;
    g.bezier([coreX + 86, coreY], [1220, coreY], [1255, br.y], [iconX - 115, br.y], br.col, {
      st: 3.0,
      a: br.t * 0.92,
      t: br.t,
      arrow: true,
      glow: 10,
      main: true,
    });

    // Bespoke vector mathematical emblem per paradigm
    if (br.kind === 'gmm') {
      // Twin Gaussian mixture bell curves
      const pts1: Point[] = [];
      const pts2: Point[] = [];
      for (let i = 0; i <= 36; i++) {
        const u = mix(-2.2, 2.2, i / 36);
        const sx = iconX + u * 44;
        const y1 = br.y + 34 - 72 * Math.exp(-((u + 0.72) ** 2) / 0.48);
        const y2 = br.y + 34 - 58 * Math.exp(-((u - 0.78) ** 2) / 0.56);
        pts1.push([sx, y1]);
        pts2.push([sx, y2]);
      }
      g.line([iconX - 98, br.y + 34, iconX + 98, br.y + 34], P.axis, 1.4, br.t * 0.75);
      g.path(pts1, P.cyan, 2.8, br.t * 0.96, true, false, 8);
      g.path(pts2, P.gold, 2.8, br.t * 0.96, true, false, 8);
    } else if (br.kind === 'vi') {
      // Variational bottleneck hourglass: x -> q(z|x) -> z -> p(x|z) -> x_hat
      const xL = iconX - 88;
      const xM = iconX;
      const xR = iconX + 88;
      g.poly(
        [
          [xL, br.y - 42],
          [xM - 16, br.y - 14],
          [xM - 16, br.y + 14],
          [xL, br.y + 42],
        ],
        {fill: P.cyan, line: P.cyan, st: 1.8, a: br.t * 0.85, fillAlpha: 0.24, glow: 6, main: true},
      );
      g.poly(
        [
          [xM + 16, br.y - 14],
          [xR, br.y - 42],
          [xR, br.y + 42],
          [xM + 16, br.y + 14],
        ],
        {fill: P.green, line: P.green, st: 1.8, a: br.t * 0.85, fillAlpha: 0.24, glow: 6, main: true},
      );
      drawGlowDot(g, xM, br.y, 10, P.gold, {a: br.t, glow: 12});
      g.tex(`z`, xM, br.y - 34, 22, 'formula', {color: P.gold, a: br.t * 0.95});
    } else {
      // Diffusion reverse-denoising trajectory: noisy cloud x_T -> clean manifold x_0
      const stagesX = [iconX - 96, iconX, iconX + 96];
      stagesX.forEach((sx, si) => {
        const noiseAmt = si === 0 ? 1.0 : si === 1 ? 0.42 : 0.0;
        const rBase = 21;
        if (si === 2) {
          drawRing(g, sx, br.y, rBase, P.gold, {st: 2.8, a: br.t * 0.98, glow: 12, main: true});
        }
        DIFFUSION_SEEDS.forEach(([ox, oy], k) => {
          const ang = (k / DIFFUSION_SEEDS.length) * Math.PI * 2;
          const cleanX = sx + Math.cos(ang) * rBase;
          const cleanY = br.y + Math.sin(ang) * rBase;
          const px = mix(cleanX, sx + ox * 28, noiseAmt);
          const py = mix(cleanY, br.y + oy * 28, noiseAmt);
          drawGlowDot(g, px, py, si === 2 ? 3.2 : 2.8, si === 0 ? P.purple : P.gold, {
            a: br.t * 0.92,
            glow: 6,
          });
        });
        if (si < 2) {
          g.line([sx + 32, br.y, stagesX[si + 1] - 32, br.y], P.gold, 2.0, br.t * 0.88, true);
        }
      });
    }

    safeText(g, br.label, iconX + 144, br.y, 24, 'anchor', {
      color: br.col,
      a: br.t * 0.98,
      align: 'left',
      maxX: 1868,
      weight: 700,
    });
  });

  if (tDiff > 0.005) {
    safeText(g, 'Diffusion ELBO', iconX + 144, 760, 22, 'anchor', {
      color: P.lightCyan,
      a: tDiff * 0.92,
      align: 'left',
      maxX: 1868,
    });
  }
}

// ===========================================================================
// Export Act 2 Painter
// ===========================================================================
const scenes: Record<string, Draw> = {
  s11_single_point_simplification: s11SinglePointSimplification,
  s12_q_reweighting_trick: s12QReweightingTrick,
  s13_jensen_yields_elbo: s13JensenYieldsElbo,
  s14_tightness_condition_question: s14TightnessConditionQuestion,
  s15_posterior_makes_bound_tight: s15PosteriorMakesBoundTight,
  s16_summing_over_dataset: s16SummingOverDataset,
  s17_monotonic_convergence_proof: s17MonotonicConvergenceProof,
  s18_kl_divergence_gap_identity: s18KlDivergenceGapIdentity,
  s19_elbo_reconstruction_vs_prior: s19ElboReconstructionVsPrior,
  s20_latent_assumptions_and_diffusion: s20LatentAssumptionsAndDiffusion,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
