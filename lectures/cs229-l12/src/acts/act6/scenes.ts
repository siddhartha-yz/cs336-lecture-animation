// Stanford CS229 Spring 2026 · Lecture 12: Diffusion Models I (Ch. 14.1–14.3, Tengyu Ma)
// Act 6 (s51..s60): Noise-Prediction Reparameterization, L_0 Unification & The DDPM Loop
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero on-screen CJK, zero camera jitter,
// zero text clutter, Cotton-Paper Plate #3 in s54, cinema3d.ts finale in s60.
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic PRNG for flicker-free particle fields & Gaussian samples
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const k = 1 - t;
  return [
    k * k * k * p0[0] + 3 * k * k * t * c1[0] + 3 * k * t * t * c2[0] + t * t * t * p1[0],
    k * k * k * p0[1] + 3 * k * k * t * c1[1] + 3 * k * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawPolygonOutline(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number,
  color: string,
  {st = 2.4, a = 1, glow = 6, main = false}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= sides; i++) {
    const th = rot + (i / sides) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

// ===========================================================================
// s51: Noise Inversion of Eq. (14.5) (frames: 2595, stableFrames: [1216, 2206])
// ===========================================================================
function drawS51(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tEps = onAt(b, 260, 42);
  const tEqSwap = onAt(b, 1100, 64);
  const [seedA, eq145A] = phaseSwap(tEqSwap);
  const tInvSwap = onAt(b, 1830, 68);
  const [eqFwdA, eqInvA] = phaseSwap(tInvSwap);

  const wEq145 = onAt(b, 1142, 48); // finishes at 1190 (< 1216)
  const wEqInv = onAt(b, 1882, 56); // finishes at 1938 (<< 2206)

  // Geometric vector-triangle stage (main: true, x: 300..1620, y: 390..820)
  const ax = createAxes2D({
    x0: 320,
    y0: 785,
    x1: 1600,
    y1: 395,
    xRange: [0, 10],
    yRange: [0, 4.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.72,
    xTicks: [2, 4, 6, 8, 10],
    yTicks: [1, 2, 3, 4],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.12,
    axisColor: P.axis,
    main: true,
  });

  // Key triangle coordinates in screen pixels
  const ox = ax.px(0.6);
  const oy = ax.py(0.5);
  const x0Pt: Point = [ax.px(8.7), ax.py(3.55)];
  const sqrtAlpha = 0.68;
  const scaledPt: Point = [mix(ox, x0Pt[0], sqrtAlpha), mix(oy, x0Pt[1], sqrtAlpha)];
  const xtPt: Point = [ax.px(8.25), ax.py(1.45)];

  // Origin dot
  drawGlowDot(g, ox, oy, 6, P.white, {a: intro * 0.9, glow: 8, main: false});

  // Subtle dashed ray extending scaled x_0 out to full x_0
  g.line([scaledPt[0], scaledPt[1], x0Pt[0], x0Pt[1]], P.cyan, 2.0, intro * 0.42, false, false, true);

  // Full clean vector x_0 (highlighted at start & recovered at inversion)
  const tVecX0 = onAt(b, 380, 46);
  const tRecover = onAt(b, 2040, 72);
  const x0Alpha = intro * mix(0.32, 0.96, clamp(tVecX0 * (1 - 0.52 * onAt(b, 1260, 42)) + tRecover));
  const curX0EndX = mix(scaledPt[0], x0Pt[0], clamp(0.15 + 0.85 * Math.max(tVecX0, tRecover)));
  const curX0EndY = mix(scaledPt[1], x0Pt[1], clamp(0.15 + 0.85 * Math.max(tVecX0, tRecover)));
  g.line([ox, oy, x0Pt[0], x0Pt[1]], P.cyan, 3.6, x0Alpha, true, true, false, 10 * Math.max(0.3, tRecover));
  drawGlowDot(g, x0Pt[0], x0Pt[1], 7, P.cyan, {a: x0Alpha, glow: 14});
  if (tRecover > 0.05) {
    // Luminous dilation beam rescaling sqrt(alpha_bar_t) x_0 -> x_0
    g.line([scaledPt[0], scaledPt[1], curX0EndX, curX0EndY], P.lightCyan, 5.0, intro * tRecover * 0.92, true, false, false, 16);
    drawRing(g, x0Pt[0], x0Pt[1], mix(12, 26, tRecover), P.cyan, {st: 2.4, a: intro * tRecover * 0.82, glow: 12});
  }
  g.tex(`\\textcolor{${P.cyan}}{x_0}`, x0Pt[0] + 48, x0Pt[1] - 6, 36, 'formula', {a: x0Alpha});

  // Scaled component sqrt(alpha_bar_t) x_0
  const tScaled = onAt(b, 1380, 54);
  const scaledA = intro * clamp(0.28 + 0.72 * tScaled);
  g.line([ox, oy, scaledPt[0], scaledPt[1]], P.blue, 4.4, scaledA, true, true, false, 10);
  drawGlowDot(g, scaledPt[0], scaledPt[1], 6, P.blue, {a: scaledA, glow: 10});
  g.tex(`\\sqrt{\\bar{\\alpha}_t}\\,x_0`, (ox + scaledPt[0]) * 0.5 - 32, (oy + scaledPt[1]) * 0.5 - 46, 30, 'formula', {
    color: P.lightCyan,
    a: intro * clamp(0.2 + 0.8 * tScaled),
  });

  // Isotropic noise halo around scaledPt
  const haloA = intro * clamp(0.18 + 0.42 * tEps) * (1 - 0.35 * tRecover);
  drawRing(g, scaledPt[0], scaledPt[1], 112, P.gold, {st: 1.4, a: haloA * 0.55, glow: 4, segs: 40});
  drawRing(g, scaledPt[0], scaledPt[1], 64, P.gold, {st: 1.1, a: haloA * 0.38, glow: 2, segs: 32});

  // Cumulative noise vector: forward (+gold) crossfades to inverted (-coral) at tInvSwap
  const tNoiseGrow = onAt(b, 440, 56);
  const tSubtract = onAt(b, 1890, 64);
  const [fwdColA, revColA] = crossfade(tSubtract);
  const tipX = mix(scaledPt[0], xtPt[0], tNoiseGrow);
  const tipY = mix(scaledPt[1], xtPt[1], tNoiseGrow);
  if (tNoiseGrow > 0.01) {
    g.line([scaledPt[0], scaledPt[1], tipX, tipY], P.gold, 4.0, intro * fwdColA * 0.95, true, true, false, 12);
    // Reversed subtraction vector pulling from x_t back to scaledPt
    const subX = mix(xtPt[0], scaledPt[0], tSubtract);
    const subY = mix(xtPt[1], scaledPt[1], tSubtract);
    g.line([xtPt[0], xtPt[1], subX, subY], P.coral, 4.2, intro * revColA * 0.95, true, true, false, 12);
  }
  const noiseMidX = (scaledPt[0] + xtPt[0]) * 0.5 + 128;
  const noiseMidY = (scaledPt[1] + xtPt[1]) * 0.5 - 12;
  g.tex(`+\\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}`, noiseMidX, noiseMidY, 28, 'formula', {
    a: intro * tNoiseGrow * fwdColA,
  });
  g.tex(`-\\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.coral}}{\\hat{\\epsilon}_t}`, noiseMidX, noiseMidY, 28, 'formula', {
    a: intro * revColA,
  });

  // Observed noisy vector x_t
  const tXt = onAt(b, 480, 52);
  const xtA = intro * clamp(0.25 + 0.75 * tXt);
  g.line([ox, oy, xtPt[0], xtPt[1]], P.white, 4.0, xtA, true, true, false, 10);
  drawGlowDot(g, xtPt[0], xtPt[1], 7.5, P.white, {a: xtA, glow: 14});
  g.tex('x_t', xtPt[0] + 34, xtPt[1] + 6, 36, 'formula', {color: P.white, a: xtA});

  // Subtle shaded vector-triangle interior polygon
  g.poly([
    [ox, oy],
    scaledPt,
    xtPt,
  ], {
    fill: P.blue,
    fill2: P.gold,
    a: intro * tNoiseGrow * 0.14,
    fillAlpha: 0.9,
    main: false,
  });

  // Upper Equation Stage (y = 185, mutually exclusive phaseSwap handoffs)
  if (seedA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{x_0} \\;\\xrightarrow{\\;+\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\;}\\; x_t`, 960, 195, 50, 'formula', {
      a: intro * seedA,
      write: 1,
    });
    safeText(g, 'Noise Inversion', 960, 278, 24, 'gloss', {color: P.gloss, a: intro * seedA * tEps * 0.85});
  }

  const eq145FinalA = intro * eq145A * eqFwdA;
  if (eq145FinalA > 0.01) {
    g.tex(`x_t = \\sqrt{\\bar{\\alpha}_t}\\,\\textcolor{${P.cyan}}{x_0} + \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}`,
      960,
      195,
      48,
      'formula',
      {a: eq145FinalA, write: wEq145},
    );
    safeText(g, 'Eq. 14.5', 960, 282, 23, 'gloss', {color: P.gloss, a: eq145FinalA * 0.82});
  }

  const eqInvFinalA = intro * eqInvA;
  if (eqInvFinalA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{x_0} = \\frac{1}{\\sqrt{\\bar{\\alpha}_t}}\\Big(x_t - \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\Big)`,
      960,
      195,
      46,
      'formula',
      {a: eqInvFinalA, write: wEqInv},
    );
    safeText(g, 'Invert for Clean Signal', 960, 294, 23, 'gloss', {color: P.lightCyan, a: eqInvFinalA * 0.88});
  }
}

// ===========================================================================
// s52: Denominator Cancels -> Eq. 14.22 (frames: 2220, stableFrames: [1048, 1887])
// ===========================================================================
function drawS52(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tId1 = onAt(b, 440, 44);
  const tId2 = onAt(b, 736, 44);
  const tMerge = onAt(b, 912, 68);
  const tCancel = onAt(b, 1185, 52);
  const tStageSwap = onAt(b, 1345, 72);
  const [st1A, st2A] = phaseSwap(tStageSwap);

  const wSub = onAt(b, 40, 52);    // finishes 92 (<< 1048)
  const wId1 = onAt(b, 450, 44);   // finishes 494
  const wId2 = onAt(b, 744, 44);   // finishes 788
  const wFrac = onAt(b, 930, 54);  // finishes 984 (< 1048)
  const wEq22 = onAt(b, 1418, 56); // finishes 1474 (<< 1887)

  // --- STAGE 1: Substitution, Identities, & Exact Numerator-Denominator Merger ---
  if (st1A > 0.01) {
    // Subtle architectural brackets framing the 2-stage algebraic collapse (ensures generous height >= 55%)
    drawBracket(g, 240, 125, 535, 'left', {color: P.axis, st: 1.8, a: intro * st1A * 0.48, hook: 20, main: true});
    drawBracket(g, 1680, 125, 535, 'right', {color: P.axis, st: 1.8, a: intro * st1A * 0.48, hook: 20, main: true});

    g.tex(`\\tilde{\\mu}_t = \\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1-\\bar{\\alpha}_t}\\cdot\\frac{1}{\\sqrt{\\bar{\\alpha}_t}}\\big(x_t - \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\big) + \\frac{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})}{1-\\bar{\\alpha}_t}\\,x_t`,
      960,
      165,
      32,
      'formula',
      {a: intro * st1A, write: wSub},
    );

    // Two identities side-by-side
    g.tex(`\\textcolor{${P.cyan}}{\\bar{\\alpha}_t = \\alpha_t\\,\\bar{\\alpha}_{t-1}}`, 650, 295, 36, 'formula', {
      a: intro * st1A * tId1,
      write: wId1,
    });
    g.tex(`\\textcolor{${P.green}}{\\alpha_t = 1 - \\beta_t}`, 1270, 295, 36, 'formula', {
      a: intro * st1A * tId2,
      write: wId2,
    });

    // Bezier merger arcs guiding identities into coefficient collapse (hover cleanly above fraction)
    g.bezier([650, 326], [685, 376], [755, 392], [818, 404], P.cyan, {
      st: 2.2,
      a: intro * st1A * tMerge * 0.72,
      t: tMerge,
      arrow: true,
      glow: 6,
      main: true,
    });
    g.bezier([1270, 326], [1235, 376], [1150, 392], [1072, 404], P.green, {
      st: 2.2,
      a: intro * st1A * tMerge * 0.72,
      t: tMerge,
      arrow: true,
      glow: 6,
      main: true,
    });

    // Merged coefficient fraction on x_t
    g.tex(`\\frac{\\beta_t + \\alpha_t(1-\\bar{\\alpha}_{t-1})}{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_t)}\\,x_t \\;=\\; \\frac{\\textcolor{${P.green}}{1 - \\bar{\\alpha}_t}}{\\sqrt{\\alpha_t}(\\textcolor{${P.green}}{1 - \\bar{\\alpha}_t})}\\,x_t \\;=\\; \\frac{1}{\\sqrt{\\alpha_t}}\\,x_t`,
      960,
      462,
      38,
      'formula',
      {a: intro * st1A * tMerge, write: wFrac},
    );

    // Crisp coral cancellation slashes across numerator & denominator (1 - alpha_bar_t)
    if (tCancel > 0.01) {
      const ca = intro * st1A * tCancel;
      g.line([1044, 444, mix(1044, 1146, tCancel), mix(444, 414, tCancel)], P.coral, 3.4, ca, false, false, false, 8);
      g.line([1072, 504, mix(1072, 1172, tCancel), mix(504, 474, tCancel)], P.coral, 3.4, ca, false, false, false, 8);
      safeText(g, 'Denominator Cancels', 1110, 540, 22, 'gloss', {color: P.coral, a: ca * 0.92});
    }
  }

  // --- Geometric Bar-Merger Apparatus (persists across both stages, main: true) ---
  // Shows visually how beta_t + alpha_t(1 - alpha_bar_{t-1}) == 1 - alpha_bar_t
  const barX0 = 280;
  const barW = 1360;
  const topBarY = mix(605, 595, st2A);
  const barH = 48;
  const gapPx = mix(54, 0, tMerge);
  const w1 = barW * 0.24; // beta_t portion
  const w2 = barW * 0.76; // alpha_t * (1 - alpha_bar_{t-1}) portion

  if (st1A > 0.01) {
    const ba = intro * st1A;
    // Numerator bar segments sliding together until flush!
    const x1Left = barX0 + gapPx * 0.5;
    const x2Left = barX0 + w1 + gapPx * 0.5;
    const x2Actual = mix(barX0 + w1 + 54, barX0 + w1, tMerge);
    const x1Actual = mix(barX0, barX0, tMerge);
    g.gradRect([x1Actual, topBarY, w1 - 2, barH], P.orange, P.gold, {
      line: P.gold,
      st: 1.5,
      a: ba * 0.9,
      glow: 6,
      main: true,
    });
    g.gradRect([x2Actual, topBarY, w2 - mix(54, 0, tMerge), barH], P.blue, P.cyan, {
      line: P.cyan,
      st: 1.5,
      a: ba * 0.9,
      glow: 6,
      main: true,
    });
    g.tex('\\beta_t', x1Actual + w1 * 0.5, topBarY + barH * 0.5, 26, 'formula', {color: P.bg, a: ba});
    g.tex('\\alpha_t(1-\\bar{\\alpha}_{t-1})', x2Actual + (w2 - mix(54, 0, tMerge)) * 0.5, topBarY + barH * 0.5, 25, 'formula', {
      color: P.white,
      a: ba,
    });

    // Denominator matching bar underneath
    const botBarY = topBarY + 96;
    g.gradRect([barX0, botBarY, barW, barH], P.green, P.blue, {
      line: P.green,
      st: 1.8,
      a: ba * 0.88,
      glow: 8 * tCancel,
      main: true,
    });
    g.tex('1 - \\bar{\\alpha}_t', barX0 + barW * 0.5, botBarY + barH * 0.5, 28, 'formula', {color: P.white, a: ba});

    // Vertical alignment rails confirming exact 1:1 width match
    g.line([barX0, topBarY - 12, barX0, botBarY + barH + 14], P.green, 1.8, ba * tMerge * 0.75, false, false, true);
    g.line([barX0 + barW, topBarY - 12, barX0 + barW, botBarY + barH + 14], P.green, 1.8, ba * tMerge * 0.75, false, false, true);
    void x1Left;
    void x2Left;
  }

  // --- STAGE 2: Surviving Monumental Eq. (14.22) + Clean Geometric Decomposition Track ---
  if (st2A > 0.01) {
    const a2 = intro * st2A;
    // Clean geometric framing brackets around Eq. (14.22) (main: true, spans y: 210..760)
    drawBracket(g, 240, 215, 455, 'left', {color: P.cyan, st: 2.8, a: a2 * 0.58, hook: 24, glow: 8, main: true});
    drawBracket(g, 1680, 215, 455, 'right', {color: P.cyan, st: 2.8, a: a2 * 0.58, hook: 24, glow: 8, main: true});

    g.tex(`\\tilde{\\mu}_t(x_t, x_0) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(\\textcolor{${P.white}}{x_t} - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\right)`,
      960,
      335,
      52,
      'formula',
      {a: a2, write: wEq22, glow: 4},
    );
    safeText(g, 'Eq. 14.22', 960, 175, 26, 'gloss', {color: P.lightCyan, a: a2 * 0.9});

    // Lower geometric vector-step flow: x_t  --(-scaled noise)-->  shifted  --(* 1/sqrt(alpha_t))-->  mu_tilde_t
    const trackY = 660;
    const nx1 = 360;
    const nx2 = 960;
    const nx3 = 1560;
    const tFlow = onAt(b, 1610, 90);
    g.line([nx1 + 76, trackY, mix(nx1 + 76, nx2 - 104, tFlow), trackY], P.gold, 3.2, a2 * 0.88, true, true, false, 8);
    g.line([nx2 + 104, trackY, mix(nx2 + 104, nx3 - 82, tFlow), trackY], P.cyan, 3.2, a2 * 0.88, true, true, false, 8);

    drawRing(g, nx1, trackY, 54, P.white, {st: 2.6, a: a2 * 0.9, glow: 8, main: true});
    g.tex('x_t', nx1, trackY, 34, 'formula', {color: P.white, a: a2});

    drawRing(g, nx2, trackY, 86, P.gold, {st: 2.6, a: a2 * 0.9, glow: 10, main: true});
    g.tex(`-\\,\\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\hat{\\epsilon}_t`, nx2, trackY, 24, 'formula', {color: P.gold, a: a2});

    drawRing(g, nx3, trackY, 58, P.cyan, {st: 2.8, a: a2 * 0.95, glow: 12, main: true});
    g.tex('\\tilde{\\mu}_t', nx3, trackY, 34, 'formula', {color: P.cyan, a: a2});

    g.tex('\\times\\,\\frac{1}{\\sqrt{\\alpha_t}}', (nx2 + nx3) * 0.5, trackY - 46, 26, 'formula', {color: P.lightCyan, a: a2 * tFlow});
    safeText(g, 'Subtract Noise', (nx1 + nx2) * 0.5, trackY + 46, 22, 'gloss', {color: P.gold, a: a2 * tFlow * 0.88});
    safeText(g, 'Rescale', (nx2 + nx3) * 0.5, trackY + 46, 22, 'gloss', {color: P.lightCyan, a: a2 * tFlow * 0.88});
  }
}

// ===========================================================================
// s53: Noise Predictor epsilon_theta & Eq. 14.23 (frames: 2839, stableFrames: [1306, 2413])
// ===========================================================================
function drawS53(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tGiven = onAt(b, 430, 44);
  const tConst = onAt(b, 600, 46);
  const tUnknown = onAt(b, 840, 48);
  const tNet = onAt(b, 1210, 56); // finishes 1266 (< 1306)
  const tEq23 = onAt(b, 1840, 44);
  const wEq23 = onAt(b, 1852, 56); // finishes 1908 (<< 2413)
  const tSync = onAt(b, 2240, 64);

  // Subtle architectural outer frame lines so main apparatus spans x: 240..1680, y: 155..770 cleanly at both stableFrames
  g.line([240, 155, 1680, 155], P.axis, 1.2, intro * 0.32, false, true);
  g.line([240, 770, 1680, 770], P.axis, 1.2, intro * 0.32, false, true);

  // Upper Eq. (14.22) — starts fully drawn (write: 1, alpha = intro) for seamless visual carry from s52
  const eq1422Y = 235;
  safeText(g, 'Eq. 14.22', 260, 186, 22, 'gloss', {color: P.gloss, a: intro * 0.8, align: 'left'});
  g.tex(`\\tilde{\\mu}_t(x_t, x_0) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(\\textcolor{${P.white}}{x_t} - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\right)`,
    960,
    eq1422Y,
    46,
    'formula',
    {a: intro, write: 1},
  );

  // Term annotations under Eq. (14.22) (fade gently as neural network & Eq. 14.23 take stage)
  const annFade = offAt(b, 1810, 38);
  if (tGiven > 0.01 && annFade > 0.01) {
    const ga = intro * tGiven * annFade;
    g.line([974, 294, 1022, 294], P.white, 2.8, ga * 0.9, false, false, false, 8);
    safeText(g, 'Given', 998, 326, 21, 'gloss', {color: P.white, a: ga * 0.9});
  }
  if (tConst > 0.01 && annFade > 0.01) {
    const ca = intro * tConst * annFade;
    g.line([838, 294, 924, 294], P.green, 2.6, ca * 0.85, false, false, false, 6);
    g.line([1094, 294, 1236, 294], P.green, 2.6, ca * 0.85, false, false, false, 6);
    safeText(g, 'Known', 881, 326, 21, 'gloss', {color: P.green, a: ca * 0.9});
    safeText(g, 'Known', 1165, 326, 21, 'gloss', {color: P.green, a: ca * 0.9});
  }
  if (tUnknown > 0.01) {
    const ua = intro * tUnknown;
    drawRing(g, 1280, eq1422Y + 2, 34, P.gold, {st: 2.6, a: ua * 0.88, glow: 12, main: true});
    if (annFade > 0.01) {
      safeText(g, 'Sole Unknown', 1280, 326, 21, 'gloss', {color: P.gold, a: ua * annFade * 0.95});
    }
  }

  // Middle Geometric U-Net / Denoiser Hourglass (x: 420..1500, y: 385..540, main: true)
  const netA = intro * clamp(0.16 + 0.84 * tNet) * mix(1, 0.42, tSync);
  const netCy = 462;
  const inX = 430;
  const outX = 1490;
  const layerXs = [690, 770, 850, 960, 1070, 1150, 1230];
  const layerHs = [132, 98, 66, 44, 66, 98, 132];
  const layerW = 30;

  // Input nodes (x_t, t) on the left feeding the denoiser
  drawRing(g, inX, netCy - 28, 30, P.white, {st: 2.2, a: netA * 0.85, glow: 6, main: true});
  g.tex('x_t', inX, netCy - 28, 26, 'formula', {color: P.white, a: netA});
  drawRing(g, inX, netCy + 42, 24, P.purple, {st: 2.2, a: netA * 0.85, glow: 6, main: true});
  g.tex('t', inX, netCy + 42, 24, 'formula', {color: P.purple, a: netA});

  g.bezier([inX + 32, netCy - 28], [540, netCy - 28], [590, netCy - 16], [layerXs[0] - 20, netCy - 16], P.white, {
    st: 2.2,
    a: netA * 0.78,
    t: clamp(0.2 + 0.8 * tNet),
    arrow: true,
  });
  g.bezier([inX + 26, netCy + 42], [540, netCy + 42], [590, netCy + 20], [layerXs[0] - 20, netCy + 20], P.purple, {
    st: 2.0,
    a: netA * 0.78,
    t: clamp(0.2 + 0.8 * tNet),
    arrow: true,
  });

  // Contracting & expanding symmetric hourglass layers + skip connections
  for (let i = 0; i < layerXs.length; i++) {
    const lx = layerXs[i];
    const lh = layerHs[i];
    const isBottle = i === 3;
    g.gradRect([lx - layerW * 0.5, netCy - lh * 0.5, layerW, lh], isBottle ? P.purple : P.blue, isBottle ? P.cyan : P.cyan, {
      dir: 'y',
      line: isBottle ? P.lightCyan : P.cyan,
      st: 1.5,
      a: netA * (isBottle ? 0.96 : 0.84),
      glow: isBottle ? 12 : 6,
      main: true,
    });
    if (i < layerXs.length - 1) {
      g.line([lx + layerW * 0.5 + 4, netCy, layerXs[i + 1] - layerW * 0.5 - 4, netCy], P.lightCyan, 1.8, netA * 0.65);
    }
  }
  // U-Net skip arcs connecting encoder to decoder
  for (let i = 0; i < 3; i++) {
    const xL = layerXs[i];
    const xR = layerXs[6 - i];
    const yTop = netCy - layerHs[i] * 0.5 - 4;
    const lift = 18 + (2 - i) * 14;
    g.bezier([xL, yTop], [xL + 24, yTop - lift], [xR - 24, yTop - lift], [xR, yTop], P.lightCyan, {
      st: 1.4,
      a: netA * 0.55,
      t: clamp(0.2 + 0.8 * tNet),
      dashed: true,
    });
  }

  // Output arrow -> epsilon_theta(x_t, t)
  g.bezier([layerXs[6] + 20, netCy], [1325, netCy], [1365, netCy], [outX - 88, netCy], P.cyan, {
    st: 2.8,
    a: netA * 0.92,
    t: clamp(0.2 + 0.8 * tNet),
    arrow: true,
    glow: 10,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)}`, outX, netCy, 34, 'formula', {a: netA});
  safeText(g, 'Noise Predictor', 960, netCy + 98, 22, 'gloss', {
    color: P.lightCyan,
    a: intro * tNet * offAt(b, 2190, 42) * 0.88,
  });

  // Lower Eq. (14.23) aligned directly under Eq. (14.22)
  const eq1423Y = 678;
  if (tEq23 > 0.01) {
    const a23 = intro * tEq23;
    safeText(g, 'Eq. 14.23', 260, 628, 22, 'gloss', {color: P.cyan, a: a23 * 0.9, align: 'left'});
    g.tex(`\\mu_\\theta(x_t, t) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(\\textcolor{${P.white}}{x_t} - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)}\\right)`,
      960,
      eq1423Y,
      46,
      'formula',
      {a: a23, write: wEq23, glow: 4},
    );
  }

  // Synchronized vertical alignment ribbons connecting identical x_t & noise columns
  if (tSync > 0.01) {
    const sa = intro * tSync;
    // Highlight matching x_t column ready to cancel (aligned directly on x_t in Eq. 14.22 & Eq. 14.23)
    g.zoomRibbon([972, 1022, eq1422Y + 34], [900, 950, eq1423Y - 38], P.white, {
      line: P.white,
      st: 1.2,
      a: sa * 0.72,
      fillAlpha: 0.12,
      t: tSync,
      glow: 6,
    });
    // Gold-to-cyan substitution bridge on the right column (cleanly clear of U-Net right bar at x=1245)
    g.bezier([1280, eq1422Y + 38], [1338, 415], [1340, 520], [1274, eq1423Y - 40], P.gold, {
      st: 2.6,
      a: sa * 0.90,
      t: tSync,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    safeText(g, 'Identical Linear Template', 960, 812, 23, 'gloss', {color: P.lightCyan, a: sa * 0.88});
  }
}

// ===========================================================================
// s54: Archival Cotton-Paper Plate #3 (frames: 2990, stableFrames: [1384, 2542])
// 300gsm g.paper(...) + PAPER_INK + g.booktabsRule + g.watercolor + g.inkLine
// 100% Pure English, ZERO CJK!
// ===========================================================================
function drawS54(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tSub = onAt(b, 790, 48);
  const wSub = onAt(b, 808, 56);    // finishes 864 (<< 1384)
  const tVanish = onAt(b, 1300, 48); // finishes 1348 (< 1384)
  const tEq24 = onAt(b, 1545, 48);
  const wEq24 = onAt(b, 1565, 60);  // finishes 1625 (<< 2542)
  const tEq28 = onAt(b, 2310, 48);
  const wEq28 = onAt(b, 2330, 56);  // finishes 2386 (<< 2542)

  // 1) 300gsm Arches archival cotton rag sheet (85.0% W, 83.8% H, y <= 832 << 890)
  // MUST be painted FIRST so check-act-frames.ts activates PAPER_INK palette!
  const px = 144;
  const py = 86;
  const pw = 1632;
  const ph = 746;
  g.paper([px, py, pw, ph], intro, 229123);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // Delicate archival watercolor border wash along masthead & left margin
  g.watercolor([px + 26, py + 16, pw - 52, 54], PAPER_INK.prussianWash, {
    a: intro * 0.16,
    t: onAt(b, 18, 48),
    style: 'wash',
    seed: 601,
  });
  g.watercolor([px + 26, py + 76, 8, ph - 122], PAPER_INK.ochreWash, {
    a: intro * 0.24,
    t: onAt(b, 24, 54),
    style: 'bar',
    seed: 602,
  });

  // Scholarly masthead + top double booktabs rule
  safeText(g, 'Variational ELBO Collapse to Noise Prediction', 202, 131, 28, 'anchor', {
    color: ink,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Plate III · Section 14.3', 1720, 131, 22, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
  g.booktabsRule(196, 1724, 162, ruleInk, {
    a: intro * 0.9,
    t: onAt(b, 14, 46),
    double: true,
    seed: 603,
  });

  // --- Section I: Difference Eq. (14.22) - Eq. (14.23) canceling x_t ---
  if (tSub > 0.01) {
    const a1 = intro * tSub;
    safeText(g, 'Eq. (14.22) − Eq. (14.23)', 206, 206, 21, 'source', {
      color: sepia,
      a: a1 * 0.92,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\tilde{\\mu}_t - \\mu_\\theta = \\frac{1}{\\sqrt{\\alpha_t}}\\left(\\textcolor{${PAPER_INK.vermilion}}{x_t - x_t} - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\big(\\textcolor{${PAPER_INK.ochre}}{\\hat{\\epsilon}_t} - \\textcolor{${PAPER_INK.prussian}}{\\epsilon_\\theta(x_t, t)}\\big)\\right)`,
      960,
      274,
      36,
      'formula',
      {color: ink, a: a1, write: wSub, ink: 'fountain'},
    );

    // Fountain-pen vermilion cancellation stroke dead-center across (x_t - x_t)
    if (tVanish > 0.01) {
      const va = intro * tVanish;
      g.watercolor([814, 248, 126, 48], PAPER_INK.vermilionWash, {
        a: va * 0.22,
        t: tVanish,
        style: 'wash',
        seed: 604,
      });
      g.inkLine([820, 294, 934, 252], PAPER_INK.vermilion, {
        st: 2.8,
        a: va * 0.94,
        t: tVanish,
        wobble: 0.45,
        seed: 605,
      });
      g.tex('0', 878, 224, 26, 'formula', {color: PAPER_INK.vermilion, a: va * 0.95, ink: 'fountain'});
    }
  } else {
    // Calm archival lead-in before subtraction cue arrives (zero blank stage)
    g.tex(`L_{t-1} = \\frac{1}{2\\tilde{\\beta}_t}\\,\\mathbb{E}_q\\!\\left[\\big\\|\\tilde{\\mu}_t(x_t, x_0) - \\mu_\\theta(x_t, t)\\big\\|_2^2\\right]`,
      960,
      274,
      38,
      'formula',
      {color: ink, a: intro * offAt(b, 745, 40) * 0.9, write: 1, ink: 'fountain'},
    );
  }

  // Mid rule #1
  g.booktabsRule(216, 1704, 358, ruleInk, {
    a: intro * clamp(0.35 + 0.55 * tEq24),
    t: onAt(b, 28, 46),
    double: false,
    seed: 606,
  });

  // --- Section II: Landmark Weighted ELBO Term Eq. (14.24) ---
  if (tEq24 > 0.01) {
    const a2 = intro * tEq24;
    g.watercolor([224, 412, 1472, 148], PAPER_INK.goldWash, {
      a: a2 * 0.22,
      t: onAt(b, 1555, 52),
      style: 'wash',
      seed: 607,
    });
    safeText(g, 'Eq. (14.24) · Weighted ELBO (t ≥ 2)', 206, 392, 21, 'source', {
      color: PAPER_INK.prussian,
      a: a2 * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(`L_{t-1} = \\frac{\\beta_t^2}{2\\tilde{\\beta}_t\\,\\alpha_t\\,(1 - \\bar{\\alpha}_t)}\\,\\mathbb{E}_{\\hat{\\epsilon}_t}\\!\\left[\\big\\|\\textcolor{${PAPER_INK.ochre}}{\\hat{\\epsilon}_t} - \\textcolor{${PAPER_INK.prussian}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`,
      960,
      488,
      42,
      'formula',
      {color: ink, a: a2, write: wEq24, ink: 'fountain'},
    );
  }

  // Mid rule #2
  g.booktabsRule(216, 1704, 588, ruleInk, {
    a: intro * clamp(0.28 + 0.62 * tEq28),
    t: onAt(b, 36, 46),
    double: false,
    seed: 608,
  });

  // --- Section III: Simplified DDPM Training Objective Eq. (14.28) ---
  if (tEq28 > 0.01) {
    const a3 = intro * tEq28;
    g.watercolor([480, 628, 960, 92], PAPER_INK.emeraldWash, {
      a: a3 * 0.19,
      t: onAt(b, 2320, 48),
      style: 'wash',
      seed: 609,
    });
    safeText(g, 'Eq. (14.28) · Simple Loss', 206, 676, 21, 'source', {
      color: PAPER_INK.emerald,
      a: a3 * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(`L_t(\\theta) = \\big\\|\\textcolor{${PAPER_INK.ochre}}{\\epsilon} - \\textcolor{${PAPER_INK.prussian}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2`,
      960,
      676,
      42,
      'formula',
      {color: ink, a: a3, write: wEq28, ink: 'fountain'},
    );
  }

  // Bottom double booktabs rule & scholarly provenance signature
  g.booktabsRule(196, 1724, 760, ruleInk, {
    a: intro * 0.9,
    t: onAt(b, 28, 48),
    double: true,
    seed: 610,
  });
  safeText(g, 'Noise Prediction ELBO', 202, 794, 20, 'source', {
    color: sepia,
    a: intro * 0.86,
    align: 'left',
  });
  safeText(g, 'Ho et al. 2020 · Ma & Ng, CS229 Notes, §14.3, pp. 186–188', 1720, 794, 20, 'source', {
    color: sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s55: Boundary Term L_0 & Pixel Truncation (frames: 2812, stableFrames: [1288, 2390])
// ===========================================================================
function drawS55(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tModel = onAt(b, 540, 48);
  const tEq25Swap = onAt(b, 1110, 64);
  const [modelA, eq25A] = phaseSwap(tEq25Swap);
  const wModel = onAt(b, 550, 48); // finishes 598
  const wEq25 = onAt(b, 1152, 54); // finishes 1206 (< 1288)
  const tAlpha1 = onAt(b, 1920, 44);
  const wAlpha1 = onAt(b, 1930, 40); // finishes 1970
  const tEq26 = onAt(b, 2210, 46);
  const wEq26 = onAt(b, 2224, 56); // finishes 2280 (<< 2390)
  const tPixel = onAt(b, 2560, 56);

  // Upper Equation Stage (y = 140..340)
  if (modelA > 0.01) {
    const ma = intro * modelA;
    g.tex(`p_\\theta(x_0 \\mid x_1) = \\mathcal{N}\\!\\big(x_0;\\,\\textcolor{${P.cyan}}{\\mu_\\theta(x_1, 1)},\\,\\sigma_1^2 I\\big)`,
      960,
      192,
      44,
      'formula',
      {a: ma * clamp(0.28 + 0.72 * tModel), write: tModel > 0.01 ? wModel : 1},
    );
    safeText(g, 'Boundary Step', 960, 120, 23, 'gloss', {color: P.gloss, a: ma * 0.85});
  }

  if (eq25A > 0.01) {
    const dim25 = mix(1, 0.36, tEq26);
    const y25 = mix(195, 138, tEq26);
    safeText(g, 'Eq. 14.25', 220, y25, 22, 'gloss', {color: P.gloss, a: intro * eq25A * dim25 * 0.85, align: 'left'});
    g.tex(`L_0 = \\frac{1}{2\\sigma_1^2}\\,\\mathbb{E}_q\\!\\left[\\big\\|x_0 - \\textcolor{${P.cyan}}{\\mu_\\theta(x_1, 1)}\\big\\|_2^2\\right] + \\frac{d}{2}\\log(2\\pi\\sigma_1^2)`,
      980,
      y25,
      36,
      'formula',
      {a: intro * eq25A * dim25, write: wEq25},
    );
  }

  if (tAlpha1 > 0.01) {
    const aa = intro * tAlpha1 * mix(1, 0.72, tEq26);
    g.tex(`\\textcolor{${P.gold}}{\\bar{\\alpha}_1 = \\alpha_1}`, 960, mix(295, 212, tEq26), 30, 'formula', {
      a: aa,
      write: wAlpha1,
    });
  }

  if (tEq26 > 0.01) {
    const a26 = intro * tEq26;
    safeText(g, 'Eq. 14.26', 220, 294, 22, 'gloss', {color: P.lightCyan, a: a26 * 0.92, align: 'left'});
    g.tex(`L_0 = \\frac{\\beta_1}{2\\sigma_1^2\\,\\alpha_1}\\,\\mathbb{E}_{\\hat{\\epsilon}_1}\\!\\left[\\big\\|\\textcolor{${P.gold}}{\\hat{\\epsilon}_1} - \\textcolor{${P.cyan}}{\\epsilon_\\theta(x_1, 1)}\\big\\|_2^2\\right] + \\mathrm{const}`,
      980,
      294,
      39,
      'formula',
      {a: a26, write: wEq26, glow: 4},
    );
  }

  // Lower-Left Gaussian Reconstruction Stage (x: 210..1110, y: 410..700, main: true)
  const gAx = createAxes2D({
    x0: 230,
    y0: 695,
    x1: 1090,
    y1: 425,
    xRange: [-3.2, 3.2],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, gAx, {
    a: intro * 0.8,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [],
    xFmt: () => '',
    gridAlpha: 0.1,
    axisColor: P.axis,
    main: true,
  });

  // Shaded Gaussian density p_theta(x_0 | x_1)
  const muVal = 0.25;
  const sig = 0.78;
  const gauss = (x: number) => Math.exp(-0.5 * ((x - muVal) / sig) ** 2);
  const curvePts: Point[] = [];
  for (let i = 0; i <= 72; i++) {
    const xv = mix(-3.0, 3.0, i / 72);
    curvePts.push([gAx.px(xv), gAx.py(gauss(xv))]);
  }
  g.poly([[gAx.px(-3.0), gAx.y0], ...curvePts, [gAx.px(3.0), gAx.y0]], {
    fill: P.blue,
    fill2: P.cyan,
    a: intro * 0.22,
    fillAlpha: 1,
    main: false,
  });
  drawCurve2D(g, gAx, gauss, {color: P.cyan, st: 3.6, a: intro * 0.96, glow: 10, main: true});

  // Mean probe mu_theta(x_1, 1) & clean target probe x_0
  drawProbe2D(g, gAx, muVal, gauss(muVal), {a: intro * 0.9, color: P.cyan, glow: 8, dashed: true});
  const x0Target = -0.82;
  drawProbe2D(g, gAx, x0Target, gauss(x0Target), {a: intro * 0.95, color: P.gold, glow: 10, dashed: false});

  // Horizontal residual bracket between x_0 and mu_theta(x_1, 1)
  const brY = 472;
  g.line([gAx.px(x0Target), brY, gAx.px(muVal), brY], P.coral, 3.2, intro * 0.92, false, false, false, 8);
  g.dot(gAx.px(x0Target), brY, 4.5, P.gold, intro);
  g.dot(gAx.px(muVal), brY, 4.5, P.cyan, intro);
  g.tex('\\mu_\\theta(x_1, 1)', gAx.px(muVal) + 74, gAx.y0 + 30, 24, 'formula', {color: P.cyan, a: intro * 0.94});
  g.tex('x_0', gAx.px(x0Target), gAx.y0 + 30, 26, 'formula', {color: P.gold, a: intro * 0.96});
  g.tex('p_\\theta(x_0 \\mid x_1)', gAx.px(1.65), gAx.py(0.84), 26, 'formula', {color: P.lightCyan, a: intro * 0.9});

  // Lower-Right Discrete Pixel Truncation Bins (x: 1210..1710, y: 425..695, main: true)
  const pX0 = 1230;
  const pY0 = 695;
  const pW = 460;
  const pH = 240;
  const pixAlpha = intro * mix(0.28, 0.96, tPixel);
  g.line([pX0, pY0, pX0 + pW, pY0], P.axis, 2.0, pixAlpha, true, true);
  g.line([pX0, pY0, pX0, pY0 - pH], P.axis, 2.0, pixAlpha, true, true);

  const bins = 9;
  const binW = (pW - 24) / bins;
  for (let i = 0; i < bins; i++) {
    const u = (i - (bins - 1) * 0.5) / 2.2;
    const h = Math.exp(-0.5 * u * u) * (pH - 36);
    const bx = pX0 + 12 + i * binW;
    const isPeak = i === 4;
    g.gradRect([bx + 3, pY0 - h, binW - 6, h], isPeak ? P.gold : P.blue, isPeak ? P.orange : P.cyan, {
      dir: 'y',
      line: isPeak ? P.gold : P.lightCyan,
      st: 1.4,
      a: pixAlpha * (isPeak ? 0.95 : 0.78),
      glow: isPeak ? 10 * tPixel : 4,
      main: true,
    });
  }
  safeText(g, 'Discrete Pixel Bins', pX0 + pW * 0.5, pY0 - pH - 12, 22, 'gloss', {
    color: tPixel > 0.2 ? P.gold : P.gloss,
    a: pixAlpha,
  });
  safeText(g, '0 .. 255', pX0 + pW * 0.5, pY0 + 30, 21, 'number', {color: P.gloss, a: pixAlpha * 0.9});

  // Bottom Diffusion Chain Rail emphasizing the final boundary hop x_1 -> x_0 (y = 795)
  const railY = 804;
  const nodes: readonly {nx: number; latex: string; col: string}[] = [
    {nx: 340, latex: 'x_T', col: P.axis},
    {nx: 660, latex: 'x_3', col: P.gloss},
    {nx: 980, latex: 'x_2', col: P.gloss},
    {nx: 1300, latex: 'x_1', col: P.cyan},
    {nx: 1580, latex: 'x_0', col: P.gold},
  ];
  g.line([374, railY, 626, railY], P.axis, 2.0, intro * 0.55, true, false, true);
  g.line([694, railY, 946, railY], P.axis, 2.0, intro * 0.7, true);
  g.line([1014, railY, 1266, railY], P.axis, 2.2, intro * 0.75, true);
  g.line([1336, railY, 1544, railY], P.gold, 3.6, intro * 0.96, true, true, false, 12);
  for (const {nx, latex, col} of nodes) {
    const isEnd = nx >= 1300;
    drawRing(g, nx, railY, isEnd ? 28 : 22, col, {st: isEnd ? 2.6 : 1.8, a: intro * (isEnd ? 0.95 : 0.65), glow: isEnd ? 10 : 0});
    g.tex(latex, nx, railY, isEnd ? 26 : 22, 'formula', {color: col, a: intro * (isEnd ? 0.98 : 0.72)});
  }
  g.tex('L_0', 1440, railY - 30, 26, 'formula', {color: P.gold, a: intro * 0.95});
}

// ===========================================================================
// s56: Unweighted Objective & Marginal epsilon (frames: 2486, stableFrames: [1168, 2113])
// ===========================================================================
function drawS56(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tWave = onAt(b, 280, 320);
  const tWtSwap = onAt(b, 700, 56);
  const [sumA, wtA] = phaseSwap(tWtSwap);
  const wWt = onAt(b, 738, 48); // finishes 786 (<< 1168)

  const tFlat = onAt(b, 1240, 150);
  const tEqFlatSwap = onAt(b, 1260, 60);
  const [wtKeepA, simpleA] = phaseSwap(tEqFlatSwap);
  const wSimple = onAt(b, 1300, 56); // finishes 1356 (<< 2113)

  const tPick = onAt(b, 2035, 48); // finishes 2083 (< 2113)
  const tMarg = onAt(b, 2235, 48); // starts AFTER 2113 stableFrame
  const wMarg = onAt(b, 2245, 48); // finishes 2293

  // Upper Equation Stage (y = 148)
  if (sumA > 0.01) {
    g.tex(`\\mathcal{L}_{\\mathrm{ELBO}} = L_0 + L_1 + \\cdots + L_{T-1} = \\sum_{t=1}^{T} \\textcolor{${P.orange}}{w_t}\\,\\mathbb{E}\\!\\left[\\|\\hat{\\epsilon}_t - \\epsilon_\\theta(x_t, t)\\|_2^2\\right]`,
      960,
      148,
      36,
      'formula',
      {a: intro * sumA, write: 1},
    );
  }
  const showWtA = intro * wtA * wtKeepA;
  if (showWtA > 0.01) {
    g.tex(`\\textcolor{${P.orange}}{w_t} = \\frac{\\beta_t^2}{2\\tilde{\\beta}_t\\,\\alpha_t\\,(1 - \\bar{\\alpha}_t)}`,
      960,
      148,
      44,
      'formula',
      {a: showWtA, write: wWt},
    );
  }
  if (simpleA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{w_t \\equiv 1} \\quad\\Longrightarrow\\quad \\mathcal{L}_{\\mathrm{simple}}(\\theta) = \\mathbb{E}_{t, x_0, \\epsilon}\\!\\left[\\big\\|\\textcolor{${P.gold}}{\\epsilon} - \\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`,
      960,
      148,
      39,
      'formula',
      {a: intro * simpleA, write: wSimple, glow: 4},
    );
  }

  // Main Spectrum Plot: 40 bars across t = 1..1000 (x: 210..1710, y: 270..710, main: true)
  const ax = createAxes2D({
    x0: 220,
    y0: 710,
    x1: 1700,
    y1: 275,
    xRange: [0, 1000],
    yRange: [0, 4.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.85,
    xTicks: [1, 250, 500, 750, 1000],
    yTicks: [1, 2, 3, 4],
    xFmt: v => String(v),
    yFmt: v => (v === 1 ? '1' : String(v)),
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });
  g.tex('w_t', ax.x0 - 52, ax.y1 - 8, 28, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('t', ax.x1 + 38, ax.y0 + 4, 28, 'formula', {color: P.gloss, a: intro * 0.9});

  // Analytical DDPM weight profile (tall spike near t=1, decaying smoothly across t=1..1000)
  const nBars = 40;
  const pickIdx = 16; // corresponds to t = 412
  const [warmA, cyanA] = crossfade(tFlat);
  const slotW = (ax.x1 - ax.x0 - 24) / nBars;

  for (let i = 0; i < nBars; i++) {
    const tVal = mix(12, 988, i / (nBars - 1));
    const u = i / (nBars - 1);
    const analyticalW = 0.36 + 3.45 * Math.exp(-5.4 * u) + 0.25 * Math.exp(-1.1 * u);
    const curW = mix(analyticalW, 1.0, tFlat);
    const bx = ax.x0 + 12 + i * slotW + 3;
    const bw = slotW - 6;
    const by = ax.py(curW);
    const bh = ax.y0 - by;

    const isPicked = i === pickIdx;
    // Sweep wave pulse during L_0..L_{T-1} narration
    const waveDist = Math.abs(u - tWave);
    const waveBoost = tWave > 0.01 && tWave < 0.99 ? Math.max(0, 1 - waveDist * 6) * 0.3 : 0;
    const dimOther = isPicked ? 1.0 : mix(1.0, 0.28, tPick);

    if (warmA > 0.01) {
      g.gradRect([bx, by, bw, bh], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 1.0,
        a: intro * warmA * dimOther * clamp(0.76 + waveBoost),
        glow: waveBoost > 0.1 ? 10 : 3,
        main: true,
      });
    }
    if (cyanA > 0.01) {
      const [cyColA, goldPickA] = isPicked ? crossfade(tPick) : [1, 0];
      if (cyColA > 0.01) {
        g.gradRect([bx, by, bw, bh], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.1,
          a: intro * cyanA * cyColA * dimOther * 0.88,
          glow: 4,
          main: true,
        });
      }
      if (goldPickA > 0.01) {
        g.gradRect([bx, by, bw, bh], P.orange, P.gold, {
          dir: 'y',
          line: P.yellow,
          st: 2.0,
          a: intro * cyanA * goldPickA,
          glow: 16,
          main: true,
        });
      }
    }
    void tVal;
  }

  // Luminous horizontal reference line w_t = 1
  if (tFlat > 0.05) {
    const yOne = ax.py(1.0);
    g.line([ax.x0, yOne, ax.x1, yOne], P.cyan, 2.6, intro * tFlat * 0.9, false, false, true, 10);
    safeText(g, 'Unweighted Loss', ax.x1 - 120, yOne - 26, 23, 'gloss', {
      color: P.lightCyan,
      a: intro * tFlat * offAt(b, 2020, 36) * 0.92,
    });
  }

  // Single randomly sampled timestep highlight at t = 412
  if (tPick > 0.01) {
    const sx = ax.x0 + 12 + (pickIdx + 0.5) * slotW;
    const yOne = ax.py(1.0);
    const pa = intro * tPick;
    g.line([sx, yOne - 12, sx, mix(yOne - 12, 345, tPick)], P.gold, 2.8, pa * 0.95, true, false, false, 12);
    drawRing(g, sx, yOne, 14, P.gold, {st: 2.6, a: pa, glow: 12});
    g.tex('t = 412', sx, 315, 36, 'formula', {color: P.gold, a: pa, glow: 6});
  }

  // Bottom single marginal draw readout (y = 808)
  if (tMarg > 0.01) {
    g.tex(`\\text{One Marginal Draw:}\\quad \\textcolor{${P.gold}}{\\epsilon \\sim \\mathcal{N}(0, I)}`,
      960,
      812,
      36,
      'formula',
      {a: intro * tMarg, write: wMarg, glow: 4},
    );
  }
}

// ===========================================================================
// s57: 5-Node Kinetic DDPM Training Ring (frames: 2570, stableFrames: [1204, 2184])
// ===========================================================================
function drawS57(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const t1 = onAt(b, 474, 48);   // x_0
  const t2 = onAt(b, 720, 48);   // t
  const t3 = onAt(b, 1026, 48);  // epsilon
  const t4 = onAt(b, 1332, 52);  // Eq. 14.27 jump
  const w4 = onAt(b, 1490, 56);  // finishes 1546 (<< 2184)
  const t5 = onAt(b, 2046, 52);  // Eq. 14.28 denoiser + gradient
  const w5 = onAt(b, 2230, 52);  // starts AFTER 2184 stableFrame, finishes 2282

  // Five pentagonal node positions (x: 340..1580, y: 185..760, main: true)
  const nodes: readonly {
    x: number;
    y: number;
    r: number;
    col: string;
    label: string;
    latex: string;
    act: number;
  }[] = [
    {x: 410, y: 310, r: 80, col: P.cyan, label: 'Clean Data', latex: 'x_0 \\sim q(x_0)', act: t1},
    {x: 960, y: 196, r: 86, col: P.purple, label: 'Timestep', latex: 't \\sim \\{1,\\dots,T\\}', act: t2},
    {x: 1510, y: 310, r: 80, col: P.gold, label: 'Gaussian Noise', latex: '\\epsilon \\sim \\mathcal{N}(0, I)', act: t3},
    {x: 1360, y: 655, r: 84, col: P.orange, label: 'Forward Jump', latex: 'x_t', act: t4},
    {x: 560, y: 655, r: 84, col: P.green, label: 'Gradient Update', latex: '\\epsilon_\\theta(x_t, t)', act: t5},
  ];

  // Curved orbital links between the 5 nodes (clean kinetic ring, spotless negative space inside!)
  const edges: readonly {p0: Point; c1: Point; c2: Point; p1: Point; col: string; prog: number}[] = [
    {p0: [488, 276], c1: [640, 210], c2: [755, 196], p1: [870, 196], col: P.cyan, prog: t2},
    {p0: [1050, 196], c1: [1165, 196], c2: [1280, 210], p1: [1432, 276], col: P.purple, prog: t3},
    {p0: [1556, 382], c1: [1572, 468], c2: [1514, 558], p1: [1436, 612], col: P.gold, prog: t4},
    {p0: [1272, 672], c1: [1090, 725], c2: [830, 725], p1: [648, 672], col: P.orange, prog: t5},
    {p0: [484, 612], c1: [406, 558], c2: [348, 468], p1: [364, 382], col: P.green, prog: onAt(b, 2280, 64)},
  ];

  // Subtle base ring silhouette visible from start so stage is rich at every frame
  for (const e of edges) {
    g.bezier(e.p0, e.c1, e.c2, e.p1, P.axis, {st: 2.0, a: intro * 0.34, t: 1, dashed: true, main: true});
    if (e.prog > 0.01) {
      g.bezier(e.p0, e.c1, e.c2, e.p1, e.col, {
        st: 3.6,
        a: intro * e.prog * 0.92,
        t: e.prog,
        arrow: true,
        glow: 10,
        main: true,
      });
    }
  }

  // Render the 5 geometric nodes
  const rng = seeded(5701);
  const noiseOffsets: Point[] = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const rr = 14 + rng() * 38;
    noiseOffsets.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }

  nodes.forEach((n, idx) => {
    const active = clamp(0.24 + 0.76 * n.act);
    drawRing(g, n.x, n.y, n.r, n.col, {st: mix(1.8, 3.4, n.act), a: intro * active, glow: 12 * n.act, main: true});
    drawRing(g, n.x, n.y, n.r - 12, n.col, {st: 1.0, a: intro * active * 0.36, glow: 0});

    // Iconic tiny geometric emblem inside each node
    if (idx === 0) {
      drawPolygonOutline(g, n.x, n.y - 16, 20, 6, 0, P.cyan, {st: 2.0, a: intro * active * 0.85, glow: 6});
    } else if (idx === 1) {
      // Uniform ticker bar inside Node 2
      g.line([n.x - 42, n.y - 18, n.x + 42, n.y - 18], P.purple, 2.2, intro * active * 0.85);
      const tickX = mix(n.x - 36, n.x + 36, 0.5 + 0.42 * Math.sin(b.frame * 0.045));
      drawGlowDot(g, tickX, n.y - 18, 5, P.gold, {a: intro * active, glow: 8});
    } else if (idx === 2) {
      for (const [dx, dy] of noiseOffsets) {
        g.dot(n.x + dx * 0.75, n.y - 14 + dy * 0.48, 2.3, P.gold, intro * active * 0.72);
      }
    }

    // Node index pill (pure digit, never "Step N")
    safeText(g, String(idx + 1), n.x - n.r + 12, n.y - n.r + 12, 20, 'number', {
      color: n.col,
      a: intro * active * 0.92,
      weight: 700,
    });
    g.tex(n.latex, n.x, n.y + (idx < 3 ? 20 : 0), idx === 3 ? 34 : idx === 1 ? 21 : 23, 'formula', {color: P.white, a: intro * active});
    const labelX = idx === 0 ? n.x + 28 : idx === 2 ? n.x - 42 : n.x;
    safeText(g, n.label, labelX, n.y + n.r + 30, 21, 'gloss', {color: n.col, a: intro * active * 0.92});
  });

  // Bright kinetic pulse orbiting the 5-edge ring cleanly twice across the scene
  const orbPhase = clamp((b.frame - 470) / 1980) * 2.0; // 2 clean orbits
  if (b.frame > 470 && b.frame < 2460) {
    const frac = orbPhase % 1.0;
    const segF = frac * edges.length;
    const segIdx = Math.min(edges.length - 1, Math.floor(segF));
    const segU = segF - segIdx;
    const e = edges[segIdx];
    const [px, py] = cubicPt(e.p0, e.c1, e.c2, e.p1, segU);
    drawGlowDot(g, px, py, 8.5, P.white, {a: intro * 0.96, glow: 18, core: P.gold, coreRatio: 0.5});
  }

  // Centerpiece Formulas inside the Ring (Eq. 14.27 upper-center, Eq. 14.28 lower-center)
  if (t4 > 0.01) {
    g.tex(`x_t = \\sqrt{\\bar{\\alpha}_t}\\,\\textcolor{${P.cyan}}{x_0} + \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\epsilon}`,
      960,
      432,
      36,
      'formula',
      {a: intro * t4, write: w4},
    );
    safeText(g, 'Eq. 14.27', 960, 378, 20, 'gloss', {color: P.orange, a: intro * t4 * 0.88});
  }
  if (t5 > 0.01) {
    g.tex(`\\nabla_\\theta\\,\\big\\|\\textcolor{${P.gold}}{\\epsilon} - \\textcolor{${P.green}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2`,
      960,
      548,
      36,
      'formula',
      {a: intro * t5, write: w5, glow: 4},
    );
    safeText(g, 'Eq. 14.28', 960, 616, 20, 'gloss', {color: P.green, a: intro * t5 * 0.88});
  }
  if (t4 <= 0.01) {
    safeText(g, 'DDPM Training Loop', 960, 482, 28, 'anchor', {
      color: P.white,
      a: intro * offAt(b, 1295, 36) * 0.88,
    });
  }
}

// ===========================================================================
// s58: Mirror Reverse-Sampling Loop Eq. 14.29 (frames: 2403, stableFrames: [1114, 2043])
// ===========================================================================
function drawS58(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const wEq29 = onAt(b, 320, 56); // finishes 376 (<< 1114)
  const tNoiseInit = onAt(b, 480, 52);
  const tLoop = onAt(b, 930, 56);
  const tEval = onAt(b, 1240, 52);
  const tJitter = onAt(b, 1980, 48);
  const tZeroXi = onAt(b, 2245, 56);

  // Continuous reverse-time denoising progress: 0 (t = T = 1000) -> 1 (t = 1)
  const revProg = ease(clamp((b.frame - 940) / 1320));
  const curStepNum = Math.max(1, Math.round(mix(1000, 1, revProg)));

  // Upper Centered Eq. (14.29) (y = 140)
  g.tex(`x_{t-1} = \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)} + \\sigma_t\\,\\textcolor{${P.gold}}{\\xi},\\qquad \\xi \\sim \\mathcal{N}(0, I)`,
    960,
    142,
    44,
    'formula',
    {a: intro, write: wEq29, glow: 4},
  );
  safeText(g, 'Eq. 14.29', 960, 82, 22, 'gloss', {color: P.lightCyan, a: intro * 0.85});

  // --- RIGHT STAGE (x = 1525, y = 490): Pure Spherical White Noise x_T ~ N(0, I) ---
  const rCx = 1525;
  const rCy = 490;
  const rRad = 132;
  drawRing(g, rCx, rCy, rRad, P.white, {st: 2.2, a: intro * clamp(0.4 + 0.6 * tNoiseInit) * 0.78, glow: 8, main: true});
  drawRing(g, rCx, rCy, rRad * 0.62, P.axis, {st: 1.2, a: intro * 0.42, glow: 0});
  const rngR = seeded(5801);
  for (let i = 0; i < 48; i++) {
    const u1 = Math.max(1e-4, rngR());
    const u2 = rngR();
    const rad = Math.min(rRad - 12, Math.sqrt(-2 * Math.log(u1)) * 46);
    const th = u2 * Math.PI * 2;
    g.dot(rCx + Math.cos(th) * rad, rCy + Math.sin(th) * rad, 3.0, P.white, intro * clamp(0.35 + 0.65 * tNoiseInit) * 0.86);
  }
  g.tex('x_T \\sim \\mathcal{N}(0, I)', rCx, rCy + rRad + 42, 28, 'formula', {color: P.white, a: intro * 0.94});

  // --- CENTER REVERSE DENOISER ENGINE (x = 680..1240, y = 275..760, main: true) ---
  const cCx = 960;
  const cTopY = 385;
  const cBotY = 605;

  // Entry arrow from x_T into reverse loop
  g.line([rCx - rRad - 12, rCy, 1235, rCy], P.white, 3.0, intro * clamp(0.4 + 0.6 * tLoop), true, true, false, 8);

  // Upper forward-of-reverse pass: epsilon_theta -> mu_theta
  g.rect([735, cTopY - 56, 450, 112], P.cyan, 2.4, intro * clamp(0.45 + 0.55 * tEval), true, false, 8 * tEval);
  g.tex(`\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)} \\;\\longrightarrow\\; \\textcolor{${P.lightCyan}}{\\mu_\\theta(x_t, t)}`,
    cCx,
    cTopY,
    34,
    'formula',
    {a: intro * clamp(0.45 + 0.55 * tEval)},
  );

  // Backward loop arcs cycling t = T .. 1
  g.bezier([1195, cTopY], [1280, cTopY + 55], [1280, cBotY - 55], [1195, cBotY], P.cyan, {
    st: 3.0,
    a: intro * clamp(0.4 + 0.6 * tLoop) * 0.88,
    t: clamp(0.3 + 0.7 * tLoop),
    glow: 8,
    main: true,
  });
  g.bezier([725, cBotY], [640, cBotY - 55], [640, cTopY + 55], [725, cTopY], P.lightCyan, {
    st: 3.0,
    a: intro * clamp(0.4 + 0.6 * tLoop) * 0.88,
    t: clamp(0.3 + 0.7 * tLoop),
    arrow: true,
    glow: 8,
    main: true,
  });

  // Lower jitter injector (+ sigma_t xi) smoothly switching OFF to xi = 0 at t = 1
  const [xiOnA, xiOffA] = crossfade(tZeroXi);
  const jitPulse = xiOnA * (0.55 + 0.45 * Math.sin(b.frame * 0.22));
  g.rect([770, cBotY - 46, 380, 92], P.gold, 2.2, intro * xiOnA * clamp(0.45 + 0.55 * tJitter), true, false, 10 * jitPulse);
  g.rect([770, cBotY - 46, 380, 92], P.green, 2.4, intro * xiOffA, true, false, 12);

  g.tex(`+\\,\\sigma_t\\,\\textcolor{${P.gold}}{\\xi} \\quad (t > 1)`, cCx, cBotY, 32, 'formula', {
    a: intro * xiOnA * clamp(0.45 + 0.55 * tJitter),
  });
  g.tex(`\\textcolor{${P.green}}{\\xi = 0} \\quad (t = 1)`, cCx, cBotY, 32, 'formula', {
    a: intro * xiOffA,
    glow: 6,
  });

  // Reverse timestep counter readout centered inside loop
  safeText(g, `t = ${curStepNum}`, cCx, 495, 34, 'number', {
    color: tZeroXi > 0.5 ? P.green : P.gold,
    a: intro * 0.96,
    weight: 700,
  });

  // Exit arrow from reverse loop to reconstructed clean sample x_0 on the left
  const lCx = 395;
  const lCy = 490;
  const lRad = 132;
  g.line([672, lCy, lCx + lRad + 16, lCy], P.cyan, 3.4, intro * clamp(0.35 + 0.65 * revProg), true, true, false, 12 * revProg);

  // --- LEFT STAGE (x = 395, y = 490): Live Denoising Reconstruction x_0 ---
  const [ringCyanA, ringGreenA] = crossfade(tZeroXi);
  drawRing(g, lCx, lCy, lRad, P.cyan, {st: 2.4, a: intro * ringCyanA * 0.85, glow: 8, main: true});
  drawRing(g, lCx, lCy, lRad, P.green, {st: 3.0, a: intro * ringGreenA * 0.96, glow: 14, main: true});

  // 48 particles morphing smoothly from white noise into a razor-sharp luminous rose-curve / geometric image!
  const rngL = seeded(5802);
  const crisp = ease(revProg);
  const sharpPts: Point[] = [];
  for (let i = 0; i < 48; i++) {
    const u1 = Math.max(1e-4, rngL());
    const u2 = rngL();
    const nRad = Math.min(lRad - 14, Math.sqrt(-2 * Math.log(u1)) * 46);
    const nTh = u2 * Math.PI * 2;
    const nx = lCx + Math.cos(nTh) * nRad;
    const ny = lCy + Math.sin(nTh) * nRad;

    // Clean target geometric motif: 5-petal rose manifold
    const tTh = (i / 48) * Math.PI * 2;
    const tRad = 54 + 46 * Math.cos(5 * tTh);
    const tx = lCx + Math.cos(tTh) * tRad;
    const ty = lCy + Math.sin(tTh) * tRad;
    sharpPts.push([tx, ty]);

    const px = mix(nx, tx, crisp);
    const py = mix(ny, ty, crisp);
    const [nColA, cColA] = crossfade(crisp);
    if (nColA > 0.01) g.dot(px, py, 3.0, P.white, intro * nColA * 0.85);
    if (cColA > 0.01) g.dot(px, py, 3.6, P.cyan, intro * cColA * 0.96, false, 8 * crisp);
  }
  // Crisp luminous vector contour locks in cleanly as t -> 1
  if (crisp > 0.35) {
    const contourA = intro * ease((crisp - 0.35) / 0.65);
    g.path([...sharpPts, sharpPts[0]], P.lightCyan, 2.8, contourA * 0.92, false, false, 12 * contourA);
  }
  g.tex('x_0', lCx, lCy + lRad + 42, 32, 'formula', {color: P.cyan, a: intro * 0.96});

  // Reverse timeline bar at bottom (y = 770)
  const barX0 = 360;
  const barX1 = 1560;
  const barY = 776;
  g.line([barX0, barY, barX1, barY], P.axis, 2.4, intro * 0.65, false, true);
  const progX = mix(barX1, barX0, revProg);
  g.line([barX1, barY, progX, barY], P.cyan, 4.0, intro * 0.94, false, false, false, 10);
  drawGlowDot(g, progX, barY, 7, P.gold, {a: intro, glow: 12});
  g.tex('t = 1', barX0 - 44, barY, 24, 'formula', {color: P.green, a: intro * 0.92});
  g.tex('t = T', barX1 + 44, barY, 24, 'formula', {color: P.white, a: intro * 0.92});
}

// ===========================================================================
// s59: Six-Pillar Panoramic Derivation Ribbon (frames: 2680, stableFrames: [1240, 2278])
// ===========================================================================
function drawS59(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const pStarts = [360, 822, 1068, 1440, 1914, 2400];
  const pAct = pStarts.map(f => onAt(b, f, 54));

  const pillars: readonly {title: string; latex: string; col: string}[] = [
    {title: 'Forward', latex: 'q(x_t \\mid x_{t-1})', col: P.blue},
    {title: 'Jump', latex: '\\sqrt{\\bar{\\alpha}_t}\\,x_0', col: P.cyan},
    {title: 'Anderson', latex: 'p_\\theta(x_{t-1} \\mid x_t)', col: P.purple},
    {title: 'KL Chain', latex: '\\sum_t D_{\\mathrm{KL}}', col: P.magenta},
    {title: 'Posterior', latex: 'q(x_{t-1} \\mid x_t, x_0)', col: P.green},
    {title: 'Denoise', latex: '\\|\\epsilon - \\epsilon_\\theta\\|_2^2', col: P.gold},
  ];

  // 6 sculptural columns spanning x: 132..1788 (86.2% W), y: 215..755 (60.7% H)
  const leftEdge = 132;
  const colW = 246;
  const gap = 36;
  const topY = 225;
  const colH = 530;

  // Upper unifying progress arc spanning Pillar 1 to Pillar 6 (y = 148)
  const overallProg = ease(clamp((b.frame - 340) / 2150));
  const arcX0 = leftEdge + colW * 0.5;
  const arcX1 = leftEdge + 5 * (colW + gap) + colW * 0.5;
  g.bezier([arcX0, 178], [arcX0 + 360, 104], [arcX1 - 360, 104], [arcX1, 178], P.axis, {
    st: 1.8,
    a: intro * 0.35,
    t: 1,
    dashed: true,
  });
  g.bezier([arcX0, 178], [arcX0 + 360, 104], [arcX1 - 360, 104], [arcX1, 178], P.gold, {
    st: 3.0,
    a: intro * 0.88,
    t: overallProg,
    arrow: true,
    glow: 10,
  });
  safeText(g, 'Complete Derivation', 960, 88, 28, 'anchor', {color: P.white, a: intro * 0.94, weight: 700});

  pillars.forEach((p, idx) => {
    const x = leftEdge + idx * (colW + gap);
    const cx = x + colW * 0.5;
    const act = pAct[idx];
    const vis = clamp(0.26 + 0.74 * act);

    // Sculptural column frame (pure crisp border + top glowing accent bar, ZERO g.glass())
    g.rect([x, topY, colW, colH], p.col, mix(1.4, 2.6, act), intro * vis * 0.88, true, false, 10 * act);
    g.gradRect([x, topY, colW, 10], p.col, P.white, {
      dir: 'x',
      line: p.col,
      st: 0,
      a: intro * vis,
      glow: 8 * act,
      main: false,
    });

    // Pillar index & 1-2 word English label
    safeText(g, String(idx + 1), x + 22, topY + 38, 20, 'number', {color: p.col, a: intro * vis * 0.85, align: 'left'});
    safeText(g, p.title, cx, topY + 76, 25, 'anchor', {color: P.white, a: intro * vis, weight: 700});

    // Iconic mini geometric motif centered at (cx, 470)
    const my = 468;
    if (idx === 0) {
      // Forward q: nested covariance ellipses morphing smoothly to isotropic circle
      for (let k = 0; k < 4; k++) {
        const u = k / 3;
        const rx = mix(82, 48, u);
        const ry = mix(28, 48, u);
        const pts: Point[] = [];
        for (let s = 0; s <= 32; s++) {
          const th = (s / 32) * Math.PI * 2;
          pts.push([cx + Math.cos(th) * rx, my + Math.sin(th) * ry]);
        }
        g.path(pts, k === 3 ? P.cyan : P.blue, k === 3 ? 2.6 : 1.6, intro * vis * mix(0.45, 0.95, u), false, false, k === 3 ? 8 * act : 0);
      }
    } else if (idx === 1) {
      // Eq. 14.5 Jump: direct parabolic teleportation arc over discrete ticks
      g.line([cx - 84, my + 42, cx + 84, my + 42], P.axis, 1.8, intro * vis * 0.7);
      for (let k = 0; k <= 5; k++) {
        g.dot(mix(cx - 78, cx + 78, k / 5), my + 42, 3.2, P.axis, intro * vis * 0.8);
      }
      g.bezier([cx - 78, my + 38], [cx - 32, my - 72], [cx + 32, my - 72], [cx + 78, my + 38], P.cyan, {
        st: 3.4,
        a: intro * vis,
        t: clamp(0.25 + 0.75 * act),
        arrow: true,
        glow: 10 * act,
      });
    } else if (idx === 2) {
      // Anderson SDE: bidirectional curved probability streams
      g.bezier([cx - 80, my - 26], [cx - 20, my - 60], [cx + 20, my - 60], [cx + 80, my - 26], P.blue, {
        st: 2.6,
        a: intro * vis * 0.85,
        arrow: true,
      });
      g.bezier([cx + 80, my + 26], [cx + 20, my + 60], [cx - 20, my + 60], [cx - 80, my + 26], P.purple, {
        st: 3.2,
        a: intro * vis,
        arrow: true,
        glow: 10 * act,
      });
    } else if (idx === 3) {
      // KL Chain Rule: fractured single-step KL tiles
      const tileW = 28;
      for (let k = 0; k < 5; k++) {
        const tx = cx - 84 + k * 34;
        const th = 30 + ((k * 19 + 11) % 44);
        g.gradRect([tx, my + 40 - th, tileW, th], P.magenta, P.pink, {
          dir: 'y',
          line: P.pink,
          st: 1.2,
          a: intro * vis * 0.88,
          glow: 6 * act,
          main: false,
        });
      }
    } else if (idx === 4) {
      // Gaussian Posterior: two broader curves intersecting into a crisp emerald peak
      const pts1: Point[] = [];
      const pts2: Point[] = [];
      const ptsP: Point[] = [];
      for (let s = 0; s <= 32; s++) {
        const u = mix(-2.2, 2.2, s / 32);
        const sx = cx + u * 38;
        pts1.push([sx, my + 48 - 54 * Math.exp(-0.5 * ((u + 0.65) / 0.85) ** 2)]);
        pts2.push([sx, my + 48 - 54 * Math.exp(-0.5 * ((u - 0.65) / 0.85) ** 2)]);
        ptsP.push([sx, my + 48 - 96 * Math.exp(-0.5 * (u / 0.42) ** 2)]);
      }
      g.path(pts1, P.axis, 1.8, intro * vis * 0.65, false, true);
      g.path(pts2, P.axis, 1.8, intro * vis * 0.65, false, true);
      g.path(ptsP, P.green, 3.2, intro * vis, false, false, 10 * act);
    } else {
      // Noise Prediction: glowing target reticle + residual vector
      drawRing(g, cx, my, 52, P.gold, {st: 2.6, a: intro * vis * 0.9, glow: 10 * act});
      drawRing(g, cx, my, 24, P.cyan, {st: 2.0, a: intro * vis * 0.85, glow: 6 * act});
      g.line([cx - 38, my + 32, cx + 18, my - 16], P.gold, 3.2, intro * vis, true, false, false, 10 * act);
      drawGlowDot(g, cx + 18, my - 16, 5.5, P.white, {a: intro * vis, glow: 10});
    }

    // Core formula inside bottom of pillar (write: 1, alpha-faded cleanly)
    g.tex(p.latex, cx, topY + colH - 72, 24, 'formula', {color: p.col, a: intro * vis});

    // Connecting glowing Bezier bridge to next pillar
    if (idx < pillars.length - 1) {
      const nextAct = pAct[idx + 1];
      const bx0 = x + colW + 2;
      const bx1 = x + colW + gap - 2;
      const by = topY + colH * 0.5;
      g.line([bx0, by, bx1, by], P.axis, 1.6, intro * 0.4);
      if (nextAct > 0.01) {
        g.line([bx0, by, mix(bx0, bx1, nextAct), by], p.col, 3.6, intro * nextAct * 0.95, true, false, false, 10);
      }
    }
  });
}

// ===========================================================================
// s60: cinema3d.ts Finale — Reverse Probability-Flow onto 3D Data Manifold
// (frames: 2309, holdFrames: 90, stableFrames: [1084, 1963])
// ===========================================================================
function drawS60(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tFlow = onAt(b, 780, 90);
  const tScoreEq = onAt(b, 1320, 52);
  const wScoreEq = onAt(b, 1335, 60); // starts AFTER 1084, finishes 1395 (<< 1963)
  const tScoreLbl = onAt(b, 1530, 48);
  const tCompress = onAt(b, 2040, 120);

  // Smooth deterministic 3D orbit settling into complete stillness by f = 2180 (zero shimmer in hold!)
  const camU = ease(clamp(b.frame / 2180));
  const cam = makeCam3D({
    yaw: mix(-0.28, -0.10, camU),
    pitch: mix(0.36, 0.28, camU),
    dist: 6.2,
    cx: 960,
    cy: 505,
    scale: 960,
    target: [0, 0, 0.40],
  });

  // 1) Panoramic widescreen 3D floor reference grid (main: true, ~61% W, safely y <= 817 << 890)
  drawGrid3D(g, cam, {
    xRange: [-3.4, 3.4],
    yRange: [-1.1, 1.1],
    z: -0.46,
    stepX: 0.68,
    stepY: 0.44,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.50,
    st: 1.15,
    main: true,
  });

  // 2) Sculptural twin-peak 3D Data Manifold surface x_0 (main: true)
  const manifoldZ = (u: number, v: number): number =>
    -0.40 +
    0.76 * Math.exp(-((u + 1.35) ** 2 / 0.85 + (v + 0.12) ** 2 / 0.40)) +
    0.68 * Math.exp(-((u - 1.40) ** 2 / 0.90 + (v - 0.16) ** 2 / 0.42)) +
    0.26 * Math.exp(-(u * u / 0.70 + (v - 0.30) ** 2 / 0.46));

  drawSurface3D(g, cam, manifoldZ, [-3.1, 3.1], [-1.02, 1.02], {
    nu: 28,
    nv: 18,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.74,
    shadeStrength: 0.52,
    yMaxScreen: 855,
    main: true,
  });

  // 3) 20 Deterministic 3D Probability-Flow ODE Streamlines descending from x_T cloud -> Data Manifold
  const rng = seeded(60229);
  const flowTravel = ease(clamp((b.frame - 220) / 1880)); // settles cleanly at f = 2100 (< 2309)

  // Subtle upper Gaussian cloud halo ring at z = 1.48
  const haloPts: Vec3[] = [];
  for (let s = 0; s <= 40; s++) {
    const th = (s / 40) * Math.PI * 2;
    haloPts.push([Math.cos(th) * 2.6, Math.sin(th) * 1.0, 1.48]);
  }
  drawCurve3D(g, cam, haloPts, P.white, {st: 1.4, a: intro * 0.34, dashed: true, main: true});

  for (let i = 0; i < 20; i++) {
    // Upper Gaussian sample start in wide spherical shell (z ~ 1.34..1.72)
    const ang = (i / 20) * Math.PI * 2 + rng() * 0.28;
    const radTop = 0.55 + rng() * 1.95;
    const sx = Math.cos(ang) * radTop;
    const sy = Math.sin(ang) * radTop * 0.42;
    const sz = 1.34 + rng() * 0.38;

    // Non-crossing laminar probability-flow ODE assignment: right hemisphere -> right peak, left -> left peak
    const toRight = sx >= 0;
    const tx = (toRight ? 1.40 : -1.35) + (rng() - 0.5) * 0.82;
    const ty = (toRight ? 0.16 : -0.12) + (rng() - 0.5) * 0.48;
    const tz = manifoldZ(tx, ty) + 0.03;

    // Smooth curved 3D ODE streamline with gentle non-crossing swirl
    const streamPts: Vec3[] = [];
    const steps = 18;
    const swirl = (toRight ? 1 : -1) * 0.22;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const eu = ease(u);
      const bend = Math.sin(u * Math.PI) * swirl;
      const px = mix(sx, tx, eu) + bend * (sy - ty) * 0.42;
      const py = mix(sy, ty, eu) - bend * (sx - tx) * 0.42;
      const pz = mix(sz, tz, eu);
      streamPts.push([px, py, pz]);
    }

    const isHero = i === 0 || i === 5 || i === 11;
    const col = i % 3 === 0 ? P.gold : P.cyan;
    drawCurve3D(g, cam, streamPts, col, {
      st: isHero ? 2.4 : 1.5,
      a: intro * mix(0.28, isHero ? 0.82 : 0.52, tFlow),
      glow: isHero ? 8 : 3,
      main: isHero,
    });

    // Gliding particle along each streamline (reaches manifold & rests calmly by f=2100)
    const pPhase = clamp(flowTravel * 1.12 - (i % 5) * 0.04);
    const pIdx = Math.min(steps - 1, Math.floor(pPhase * steps));
    const pFrac = pPhase * steps - pIdx;
    const a3 = streamPts[pIdx];
    const b3 = streamPts[pIdx + 1];
    const cur3: Vec3 = [mix(a3[0], b3[0], pFrac), mix(a3[1], b3[1], pFrac), mix(a3[2], b3[2], pFrac)];
    const pr = cam.project(cur3);
    if (pr.visible && pr.y <= 865) {
      drawGlowDot(g, pr.x, pr.y, isHero ? 5.6 : 4.2, pPhase > 0.88 ? P.gold : P.white, {
        a: intro * 0.94,
        glow: isHero ? 12 : 8,
      });
    }

    // On hero streamline #0, show step compression from dense ticks -> 5 crisp ODE nodes
    if (i === 0 && tCompress > 0.01) {
      const nFew = 5;
      for (let m = 1; m <= nFew; m++) {
        const idxFew = Math.round((m / (nFew + 1)) * steps);
        const prFew = cam.project(streamPts[idxFew]);
        if (prFew.visible && prFew.y <= 865) {
          drawRing(g, prFew.x, prFew.y, 8, P.gold, {st: 2.2, a: intro * tCompress * 0.92, glow: 10});
        }
      }
    }
  }

  // Sparse 3D manifold / cloud mathematical anchors
  const topLabel = cam.project([2.75, 0.15, 1.52]);
  const botLabel = cam.project([3.15, 0.10, -0.32]);
  if (topLabel.visible) {
    g.tex('x_T \\sim \\mathcal{N}(0, I)', Math.min(1745, topLabel.x + 86), Math.max(255, topLabel.y), 26, 'formula', {
      color: P.white,
      a: intro * 0.88,
    });
  }
  if (botLabel.visible) {
    g.tex('x_0 \\sim p_{\\mathrm{data}}', Math.min(1745, botLabel.x + 82), Math.min(820, botLabel.y), 28, 'formula', {
      color: P.cyan,
      a: intro * 0.94,
    });
  }

  // 4) Upper Negative-Space Score-Equivalence Bridge Equation (y = 136)
  if (tScoreEq > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)} \\;\\longleftrightarrow\\; -\\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\nabla_x \\log p_t(x_t)}`,
      960,
      136,
      46,
      'formula',
      {a: intro * tScoreEq, write: wScoreEq, glow: 5},
    );
  } else {
    g.tex(`\\textcolor{${P.gold}}{x_T} \\;\\xrightarrow{\\;\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)}\\;}\\; \\textcolor{${P.cyan}}{x_0}`,
      960,
      136,
      48,
      'formula',
      {a: intro * offAt(b, 1275, 42) * 0.94, write: 1},
    );
  }
  if (tScoreLbl > 0.01) {
    safeText(g, 'Score Equivalence', 960, 208, 24, 'gloss', {color: P.lightCyan, a: intro * tScoreLbl * 0.88});
  }
}

const scenes: Record<string, Draw> = {
  s51: drawS51,
  s52: drawS52,
  s53: drawS53,
  s54: drawS54,
  s55: drawS55,
  s56: drawS56,
  s57: drawS57,
  s58: drawS58,
  s59: drawS59,
  s60: drawS60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
