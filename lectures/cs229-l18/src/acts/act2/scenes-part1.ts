// Act 2 (Part 1): s11_shifted_rewards_paradox .. s15_thousand_scale_variance_demo
// True 3B1B v4 Gold Standard: pure #000000 velvet stage, pure-English labels, zero camera jitter.
import {
  Clock,
  Stage,
  clamp,
  ease,
  mix,
  type Point,
} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

/** Smoothly draw a partial sector arc (pie slice outline + translucent fill). */
function drawSector(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  fill: string,
  line: string,
  a: number,
  fillAlpha = 0.24,
  segs = 28,
  main = true,
): void {
  if (a <= 0 || r <= 1) return;
  const pts: Point[] = [[cx, cy]];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, line, st: 2.2, a, fillAlpha, main});
}

/** Smoothly draw a partial horizontal arrow from x0 toward x1 at y. */
function drawHVector(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {
    st = 6,
    a = 1,
    t = 1,
    glow = 10,
    main = true,
  }: {st?: number; a?: number; t?: number; glow?: number; main?: boolean} = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.005) return;
  const curX = mix(x0, x1, u);
  g.line([x0, y, curX, y], color, st, a, u > 0.15, main, false, glow);
}

// ===========================================================================
// s11_shifted_rewards_paradox (frames: 2798)
// State s_t splits into weak action (return 10) & strong action (return 11).
// Without a baseline, both vectors extend strongly rightward; both probabilities
// are pushed upward on the policy wheel.
// ===========================================================================
const s11_shifted_rewards_paradox: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tZero = on(b, 'zeroMean', 48);
  const tFinite = on(b, 'finite', 44);
  const tFocus = on(b, 'focus', 44);
  const tWeak = on(b, 'weak10', 46);
  const tStrong = on(b, 'strong11', 46);
  const tNoBase = on(b, 'noBase', 44);
  const tBoth = on(b, 'bothPush', 52);

  // Top equation: transitions cleanly via phaseSwap when concrete example begins
  const [eq1Out, eq2In] = phaseSwap(on(b, 'focus', 44));
  if (eq1Out > 0.004) {
    g.tex(`\\mathbb{E}\\!\\left[\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)\\,(R_{\\ge t} - \\textcolor{${P.gold}}{B})\\right] = \\mathbb{E}\\!\\left[\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)\\,R_{\\ge t}\\right]`,
      960, 108, 36, 'formula', {color: P.white, a: intro * eq1Out, write: tZero});
  }
  if (eq2In > 0.004) {
    g.tex(`\\widehat{\\nabla}_\\theta \\eta(\\theta) \\;\\propto\\; \\textcolor{${P.green}}{+11}\\,\\nabla_\\theta \\log \\pi_\\theta(a_1 \\mid s_t) \\;+\\; \\textcolor{${P.orange}}{+10}\\,\\nabla_\\theta \\log \\pi_\\theta(a_2 \\mid s_t)`,
      960, 108, 36, 'formula', {color: P.white, a: eq2In, write: 1});
  }

  // Opening conceptual balance halo (fades out cleanly before concrete diagram dominates)
  const haloOut = 1 - tFocus;
  if (intro * haloOut > 0.005) {
    const ha = intro * haloOut;
    const cx = 960;
    const cy = 475;
    drawRing(g, cx, cy, 200, P.cyan, {st: 2.2, a: ha * 0.55, glow: 8, main: true});
    drawRing(g, cx, cy, 128, P.gold, {st: 1.8, a: ha * 0.45, glow: 6, main: true});
    // Left vs right balanced expectation arcs
    g.line([cx - 320, cy, cx + 320, cy], P.axis, 2, ha * 0.65, false, true);
    drawGlowDot(g, cx, cy, 8, P.white, {a: ha, glow: 10, main: true});
    // Sample dots appearing when finite empirical trajectories arrive
    const sampleAngles = [0.22, 0.78, 1.34, 1.95, 2.52, 3.18, 3.74, 4.35, 4.92, 5.58];
    for (let i = 0; i < sampleAngles.length; i++) {
      const ang = sampleAngles[i];
      const rad = 128 + (i % 2 === 0 ? 72 : -22);
      const sx = cx + Math.cos(ang) * rad;
      const sy = cy + Math.sin(ang) * rad;
      const dotA = ha * ease((b.frame - (882 + i * 10)) / 24);
      if (dotA > 0.005) {
        drawGlowDot(g, sx, sy, 6.5, i % 2 === 0 ? P.cyan : P.gold, {a: dotA, glow: 8, main: true});
      }
    }
    safeText(g, 'Exact Expectation', cx, cy - 232, 24, 'anchor', {
      color: P.gloss,
      a: ha * (1 - tFinite * 0.5),
    });
    safeText(g, 'Finite Sampled Trajectories', cx, cy + 240, 24, 'anchor', {
      color: P.cyan,
      a: ha * tFinite,
    });
  }

  // Main concrete apparatus (s_t -> 2 action branches -> raw weight bars -> policy probability wheel)
  const stageA = tFocus;
  if (stageA > 0.004) {
    const sx = 205;
    const sy = 490;
    const yStrong = 350;
    const yWeak = 630;
    const nodeX = 430;

    // Branches from s_t to strong (a_1) and weak (a_2)
    g.bezier([sx + 28, sy - 10], [sx + 105, sy - 10], [nodeX - 100, yStrong], [nodeX - 24, yStrong], P.green, {
      st: 3.4,
      a: stageA * mix(0.25, 1, tStrong),
      t: clamp(stageA * 1.15),
      arrow: true,
      glow: 8,
      main: true,
    });
    g.bezier([sx + 28, sy + 10], [sx + 105, sy + 10], [nodeX - 100, yWeak], [nodeX - 24, yWeak], P.orange, {
      st: 3.4,
      a: stageA * mix(0.25, 1, tWeak),
      t: clamp(stageA * 1.15),
      arrow: true,
      glow: 8,
      main: true,
    });

    // State s_t node
    drawRing(g, sx, sy, 32, P.cyan, {st: 3.0, a: stageA, glow: 10, main: true});
    g.dot(sx, sy, 26, P.bg, stageA, false, 0);
    g.tex('s_t', sx, sy + 2, 32, 'formula', {color: P.white, a: stageA});

    // Strong action node (upper)
    const strongA = stageA * mix(0.3, 1, tStrong);
    drawRing(g, nodeX, yStrong, 26, P.green, {st: 2.8, a: strongA, glow: 10, main: true});
    g.tex('a_1', nodeX, yStrong + 2, 28, 'formula', {color: P.green, a: strongA});
    safeText(g, 'Strong', nodeX, yStrong - 48, 22, 'anchor', {color: P.green, a: strongA});

    // Weak action node (lower)
    const weakA = stageA * mix(0.3, 1, tWeak);
    drawRing(g, nodeX, yWeak, 26, P.orange, {st: 2.8, a: weakA, glow: 10, main: true});
    g.tex('a_2', nodeX, yWeak + 2, 28, 'formula', {color: P.orange, a: weakA});
    safeText(g, 'Weak', nodeX, yWeak + 52, 22, 'anchor', {color: P.orange, a: weakA});

    // Horizontal raw-return weight axis (x = 560..1240, values 0..12)
    const axX0 = 560;
    const axX1 = 1220;
    const xOf = (v: number) => mix(axX0, axX1, v / 12);
    const barBaseA = stageA * mix(0.3, 1, Math.max(tWeak, tStrong));

    // Zero baseline vertical guide & subtle grid ticks
    g.line([axX0, 250, axX0, 720], P.white, 2.4, barBaseA * 0.9, false, true);
    g.line([axX0, 720, axX1 + 22, 720], P.axis, 2.0, barBaseA * 0.85, true, true);
    for (const tk of [0, 5, 10, 11]) {
      const tx = xOf(tk);
      g.line([tx, 714, tx, 726], P.gloss, 1.8, barBaseA * 0.85, false, false);
      g.text(String(tk), tx, 748, 21, 'number', {color: P.gloss, a: barBaseA * 0.9});
      if (tk > 0) {
        g.line([tx, 260, tx, 714], P.axis, 1, barBaseA * 0.16, false, false, true);
      }
    }
    safeText(g, 'Raw Returns: 10 vs 11', (axX0 + axX1) * 0.5, 224, 24, 'anchor', {
      color: P.gloss,
      a: barBaseA,
    });

    // Strong return +11 bar + force vector
    const len11 = (xOf(11) - axX0) * tStrong;
    if (len11 > 2) {
      g.gradRect([axX0, yStrong - 24, len11, 48], P.blue, P.green, {
        dir: 'x',
        line: P.green,
        st: 1.8,
        a: 0.78 * tStrong,
        glow: 8 * tNoBase,
        main: true,
      });
      drawHVector(g, axX0, xOf(11), yStrong, P.green, {
        st: 4.2,
        a: tStrong,
        t: tStrong,
        glow: 10,
        main: true,
      });
      g.tex(`+11`, xOf(11) + 46, yStrong + 2, 30, 'number', {
        color: P.green,
        a: tStrong,
        align: 'left',
      });
    }

    // Weak return +10 bar + force vector (also huge positive push!)
    const len10 = (xOf(10) - axX0) * tWeak;
    if (len10 > 2) {
      g.gradRect([axX0, yWeak - 24, len10, 48], P.gold, P.orange, {
        dir: 'x',
        line: P.orange,
        st: 1.8,
        a: 0.78 * tWeak,
        glow: 8 * tNoBase,
        main: true,
      });
      drawHVector(g, axX0, xOf(10), yWeak, P.orange, {
        st: 4.2,
        a: tWeak,
        t: tWeak,
        glow: 10,
        main: true,
      });
      g.tex(`+10`, xOf(10) + 46, yWeak + 2, 30, 'number', {
        color: P.orange,
        a: tWeak,
        align: 'left',
      });
    }

    // Small delta bracket showing 10 vs 11 is only a +1 edge on top of +10
    if (tNoBase > 0.01) {
      const x10 = xOf(10);
      const x11 = xOf(11);
      g.line([x10, 470, x10, 510], P.gold, 2, tNoBase * 0.85, false, false, true);
      g.line([x11, 470, x11, 510], P.gold, 2, tNoBase * 0.85, false, false, true);
      g.line([x10, 490, x11, 490], P.gold, 2.4, tNoBase * 0.9, false, false);
      g.tex('+1', (x10 + x11) * 0.5, 456, 24, 'number', {color: P.gold, a: tNoBase});
    }

    // Right: Policy Probability Dial (both actions being pushed outward simultaneously!)
    const dialA = mix(0.25, 1, tNoBase) * stageA;
    const dcx = 1585;
    const dcy = 485;
    const dR = 165;
    drawRing(g, dcx, dcy, dR, P.axis, {st: 2.2, a: dialA * 0.8, glow: 0, main: true});
    // Slight deterministic tilt toward a_1 as both push outward
    const splitAngle = mix(0, 0.14, tBoth);
    drawSector(g, dcx, dcy, dR - 4, -Math.PI * 0.92, -0.06 + splitAngle, P.green, P.green, dialA, 0.22, 24, true);
    drawSector(g, dcx, dcy, dR - 4, 0.06 + splitAngle, Math.PI * 0.92, P.orange, P.orange, dialA, 0.22, 24, true);

    g.tex('\\pi_\\theta(a_1 \\mid s_t)', dcx + 10, dcy - 76, 26, 'formula', {color: P.green, a: dialA});
    g.tex('\\pi_\\theta(a_2 \\mid s_t)', dcx + 10, dcy + 78, 26, 'formula', {color: P.orange, a: dialA});

    // Outward push arrows on BOTH halves when tBoth rises
    if (tBoth > 0.01) {
      const pGrow = mix(0, 56, tBoth);
      // Up-right push on strong a_1
      g.line(
        [dcx + 86, dcy - 118, dcx + 86 + pGrow * 0.65, dcy - 118 - pGrow * 0.78],
        P.green,
        4.2,
        tBoth,
        true,
        true,
        false,
        12,
      );
      // Down-right push on weak a_2 (paradox: ALSO pushed upward!)
      g.line(
        [dcx + 86, dcy + 118, dcx + 86 + pGrow * 0.58, dcy + 118 + pGrow * 0.72],
        P.orange,
        4.2,
        tBoth,
        true,
        true,
        false,
        12,
      );
      safeText(g, 'Both Reinforced', dcx, dcy + dR + 58, 26, 'anchor', {
        color: P.gold,
        a: tBoth,
        weight: 700,
      });
    }
  }
};

// ===========================================================================
// s12_centered_advantage_clarity (frames: 2752)
// Golden laser baseline B = 10.5 cuts in; coordinate axis smoothly shifts left
// by 10.5. Weak action flips to coral -0.5, strong action refines to green +0.5.
// Right side: vector combiner compass proves identical theoretical expectation.
// ===========================================================================
const s12_centered_advantage_clarity: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const tCut = on(b, 'baseCut', 48);
  const tShift = on(b, 'minusHalf', 64);
  const tPlus = on(b, 'plusHalf', 44);
  const tExp = on(b, 'exactExp', 52);
  const tFocus = on(b, 'focus', 44);
  const tClean = on(b, 'cleanSig', 44);
  const tPen = on(b, 'penalize', 38);
  const tRew = on(b, 'reward', 38);

  // Top formula swap: Raw {10, 11} -> Centered {-0.5, +0.5}
  const [f1Out, f2In] = phaseSwap(on(b, 'minusHalf', 46));
  if (f1Out > 0.004) {
    g.tex(
      `R_{\\ge t} \\in \\{10,\\; 11\\}, \\qquad \\textcolor{${P.gold}}{B = 10.5}`,
      960,
      106,
      40,
      'formula',
      {color: P.white, a: intro * f1Out, write: 1},
    );
  }
  if (f2In > 0.004) {
    g.tex(
      `R_{\\ge t} - \\textcolor{${P.gold}}{10.5} \\;=\\; \\{\\textcolor{${P.coral}}{-0.5},\\; \\textcolor{${P.green}}{+0.5}\\}`,
      960,
      106,
      42,
      'formula',
      {color: P.white, a: f2In, write: 1},
    );
  }

  // Left-center axis panel (x = 160..1180)
  // Before shift: domain [0, 12], B = 10.5 at x = 1052.
  // After shift: domain [-1.6, +1.6] centered on origin x = 670 so -0.5 and +0.5 are grand & vivid!
  const axL = 160;
  const axR = 1180;
  const yStrong = 355;
  const yWeak = 595;
  const axY = 715;

  const domMin = mix(0, -1.5, tShift);
  const domMax = mix(12, 1.5, tShift);
  const xOf = (v: number) => mix(axL, axR, (v - domMin) / (domMax - domMin));

  // Baseline value in displayed coordinate (starts at 10.5, becomes 0 after shift)
  const baseVal = mix(10.5, 0, tShift);
  const baseX = xOf(baseVal);
  const strongVal = mix(11, 0.5, tShift);
  const weakVal = mix(10, -0.5, tShift);
  const originVal = mix(0, 0, tShift);
  const originX = xOf(originVal);

  // Horizontal axis line
  g.line([axL - 16, axY, axR + 20, axY], P.gloss, 2.2, intro * 0.9, true, true);

  // Smooth tick crossfade between raw ticks (0, 5, 10, 11) and centered ticks (-1, -0.5, 0, +0.5, +1)
  const [rawTickA, cenTickA] = crossfade(tShift);
  if (rawTickA > 0.01) {
    for (const tk of [0, 5, 10, 11]) {
      const tx = xOf(tk);
      if (tx >= axL - 5 && tx <= axR + 5) {
        g.line([tx, axY - 6, tx, axY + 6], P.gloss, 1.8, intro * rawTickA * 0.85, false, false);
        g.text(String(tk), tx, axY + 28, 21, 'number', {color: P.gloss, a: intro * rawTickA * 0.9});
      }
    }
  }
  if (cenTickA > 0.01) {
    for (const tk of [-1, -0.5, 0, 0.5, 1]) {
      const tx = xOf(tk);
      const lbl = tk > 0 ? `+${tk}` : tk < 0 ? `${tk}` : '0';
      g.line([tx, axY - 6, tx, axY + 6], P.gloss, 1.8, cenTickA * 0.9, false, false);
      g.text(lbl, tx, axY + 28, 22, 'number', {
        color: tk === 0 ? P.gold : P.gloss,
        a: cenTickA * 0.95,
      });
    }
  }

  // Golden vertical baseline cut B = 10.5 (drops in at tCut, slides smoothly to center origin 0)
  if (tCut > 0.005) {
    const cutBottom = mix(220, axY, tCut);
    g.line([baseX, 220, baseX, cutBottom], P.gold, 3.2, tCut, false, true, false, 12);
    safeText(g, 'Baseline 10.5', baseX, 198, 24, 'anchor', {
      color: P.gold,
      a: tCut,
      weight: 700,
    });
  }

  // Strong action bar & vector: smoothly transforms from [0 -> 11] to [0 -> +0.5]
  const strongStartX = mix(originX, baseX, tShift);
  const strongEndX = xOf(strongVal);
  const strongW = Math.max(4, strongEndX - strongStartX);
  const rewGlow = mix(8, 18, tRew);
  g.gradRect([strongStartX, yStrong - 26, strongW, 52], P.blue, P.green, {
    dir: 'x',
    line: P.green,
    st: 2.0,
    a: intro * 0.8,
    glow: rewGlow,
    main: true,
  });
  drawHVector(g, strongStartX, strongEndX, yStrong, P.green, {
    st: 4.5,
    a: intro,
    t: 1,
    glow: rewGlow,
    main: true,
  });
  safeText(g, 'Strong Action', Math.min(strongStartX, strongEndX) - 18, yStrong, 22, 'anchor', {
    color: P.green,
    a: intro * mix(0.65, 1, tPlus),
    align: 'right',
    minX: 52,
  });
  // Strong numeric label crossfade: +11 -> +0.5
  if (rawTickA > 0.01) {
    g.tex('+11', strongEndX + 20, yStrong + 2, 30, 'number', {
      color: P.green,
      a: intro * rawTickA,
      align: 'left',
    });
  }
  if (cenTickA > 0.01) {
    g.tex('+0.5', strongEndX + 22, yStrong + 2, 34, 'number', {
      color: P.green,
      a: cenTickA,
      align: 'left',
    });
  }

  // Weak action bar & vector: smoothly flips from rightward orange [0 -> 10] to leftward coral [0 -> -0.5]
  const weakStartX = mix(originX, baseX, tShift);
  const weakEndX = xOf(weakVal);
  const [orangeA, coralA] = crossfade(tShift);
  const penGlow = mix(8, 18, tPen);
  const wLeft = Math.min(weakStartX, weakEndX);
  const wWidth = Math.max(4, Math.abs(weakEndX - weakStartX));
  if (orangeA > 0.01) {
    g.gradRect([wLeft, yWeak - 26, wWidth, 52], P.gold, P.orange, {
      dir: 'x',
      line: P.orange,
      st: 2.0,
      a: intro * orangeA * 0.8,
      glow: 6,
      main: true,
    });
    drawHVector(g, weakStartX, weakEndX, yWeak, P.orange, {
      st: 4.5,
      a: intro * orangeA,
      t: 1,
      glow: 6,
      main: true,
    });
    g.tex('+10', weakEndX + 20, yWeak + 2, 30, 'number', {
      color: P.orange,
      a: intro * orangeA,
      align: 'left',
    });
  }
  if (coralA > 0.01) {
    g.gradRect([wLeft, yWeak - 26, wWidth, 52], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 2.0,
      a: coralA * 0.82,
      glow: penGlow,
      main: true,
    });
    drawHVector(g, weakStartX, weakEndX, yWeak, P.coral, {
      st: 4.5,
      a: coralA,
      t: 1,
      glow: penGlow,
      main: true,
    });
    g.tex('-0.5', weakEndX - 24, yWeak + 2, 34, 'number', {
      color: P.coral,
      a: coralA,
      align: 'right',
    });
  }
  safeText(g, 'Weak Action', Math.max(weakStartX, weakEndX) + 22, yWeak, 22, 'anchor', {
    color: P.coral,
    a: cenTickA * mix(0.75, 1, tPen),
    align: 'left',
  });

  // Explicit Penalize / Reward tags arriving on cue
  if (tPen > 0.01) {
    safeText(g, 'Penalize Below Average', (weakStartX + weakEndX) * 0.5, yWeak + 56, 22, 'anchor', {
      color: P.coral,
      a: tPen,
      weight: 700,
    });
  }
  if (tRew > 0.01) {
    safeText(g, 'Reward Above Average', (strongStartX + strongEndX) * 0.5, yStrong - 56, 22, 'anchor', {
      color: P.green,
      a: tRew,
      weight: 700,
    });
  }

  // Right panel: Vector Combiner Compass showing Identical Expectation
  const compA = tExp;
  if (compA > 0.005) {
    const cx = 1545;
    const cy = 485;
    const rad = 185;
    drawRing(g, cx, cy, rad, P.axis, {st: 1.8, a: compA * 0.55, main: true});
    g.line([cx - rad - 16, cy, cx + rad + 16, cy], P.axis, 1.2, compA * 0.35, false, false, true);
    g.line([cx, cy - rad - 16, cx, cy + rad + 16], P.axis, 1.2, compA * 0.35, false, false, true);

    // Raw huge opposing components (+11 up-right, +10 down-left-ish) fading gently as focus lands
    const rawDim = mix(0.85, 0.28, tClean);
    g.line([cx, cy, cx + 150, cy - 115], P.green, 2.4, compA * rawDim, true, true, true);
    g.line([cx, cy, cx - 120, cy + 115], P.orange, 2.4, compA * rawDim, true, true, true);

    // Centered crisp components (+0.5 and -0.5 both aligned with resultant!)
    const cenGain = tFocus;
    if (cenGain > 0.01) {
      g.line([cx, cy, cx + 52 * cenGain, cy - 36 * cenGain], P.green, 3.6, compA * cenGain, true, true, false, 8);
      g.line([cx + 52 * cenGain, cy - 36 * cenGain, cx + 104 * cenGain, cy - 72 * cenGain], P.cyan, 3.6, compA * cenGain, true, true, false, 8);
    }

    // Exact identical resultant mean vector in luminous gold
    g.line([cx, cy, cx + 104 * compA, cy - 72 * compA], P.gold, 5.0, compA, true, true, false, 14);
    drawGlowDot(g, cx, cy, 6, P.white, {a: compA, glow: 8, main: true});

    g.tex(`\\mathbb{E}[\\hat{g}]`, cx + 124, cy - 92, 28, 'formula', {color: P.gold, a: compA});
    safeText(g, 'Same Mean Vector', cx, cy + rad + 42, 24, 'anchor', {
      color: P.gold,
      a: compA,
    });
    safeText(g, 'Cleaner Finite Signal', cx, cy + rad + 78, 22, 'anchor', {
      color: P.cyan,
      a: tClean,
    });
  }
};

// ===========================================================================
// s13_state_dependent_baseline_question (kind: question, frames: 2474, hold: 180)
// DESIGNATED QUESTION #1!
// MUST keep (880..1040, 770..885) SPOTLESS PURE BLACK for the 180f #FFD43B timer!
// All artwork stays within y <= 750.
// ===========================================================================
const s13_state_dependent_baseline_question: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const tFixed = on(b, 'fixed105', 46);
  const tState1 = on(b, 'state1', 46);
  const tFocus = on(b, 'focus', 44);
  const tState2 = on(b, 'state2', 46);
  const tZeroOne = on(b, 'zeroOne', 44);
  const tRigid = on(b, 'rigidFail', 46);
  const tCannot = on(b, 'cannotCenter', 46);
  const tLetB = on(b, 'letB', 42);
  const tVarRed = on(b, 'varRed', 44);

  // Number-line geometry: domain [-1.5, 12.2] mapped to x in [250, 1740]
  const axL = 250;
  const axR = 1740;
  const xOf = (v: number) => mix(axL, axR, (v + 1.5) / 13.7);
  const yTrack1 = 295;
  const yTrack2 = 535;
  const xBase = xOf(10.5);

  // Top concise mathematical context
  g.tex(
    `\\textcolor{${P.gold}}{B = 10.5} \\quad \\text{(single global constant)}`,
    960,
    98,
    36,
    'formula',
    {color: P.white, a: intro * mix(0.4, 1, tFixed), write: 1},
  );

  // Track 1: State s^(1), returns in [10, 11]
  const a1 = intro * mix(0.45, 1, tState1);
  g.line([axL, yTrack1, axR + 18, yTrack1], P.gloss, 2.2, a1 * 0.85, true, true);
  g.tex(`s^{(1)}`, 155, yTrack1 + 2, 34, 'formula', {color: P.gold, a: a1});
  safeText(g, 'State 1: [10, 11]', 155, yTrack1 - 42, 22, 'anchor', {
    color: P.gold,
    a: a1 * tState1,
    minX: 54,
  });

  // Track 1 ticks
  for (const tk of [0, 1, 5, 10, 11]) {
    const tx = xOf(tk);
    g.line([tx, yTrack1 - 6, tx, yTrack1 + 6], P.axis, 1.8, a1 * 0.85, false, false);
    g.text(String(tk), tx, yTrack1 + 48, 20, 'number', {color: P.gloss, a: a1 * 0.85});
  }

  // Highlighted [10, 11] return band on Track 1
  if (tFocus > 0.01) {
    const x10 = xOf(10);
    const x11 = xOf(11);
    g.gradRect([x10, yTrack1 - 24, x11 - x10, 48], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: 0.72 * tFocus,
      glow: 10,
      main: true,
    });
    const samples1 = [10.12, 10.35, 10.52, 10.74, 10.91];
    for (const v of samples1) {
      drawGlowDot(g, xOf(v), yTrack1, 5.5, P.gold, {a: tFocus, glow: 8, main: true});
    }
    g.tex(`[-0.5,\\; +0.5]`, x10 - 20, yTrack1 - 44, 26, 'formula', {
      color: P.green,
      a: tRigid,
      align: 'right',
    });
  }

  // Track 2: State s^(2), returns in [0, 1]
  const a2 = intro * mix(0.25, 1, tState2);
  g.line([axL, yTrack2, axR + 18, yTrack2], P.gloss, 2.2, a2 * 0.85, true, true);
  g.tex(`s^{(2)}`, 155, yTrack2 + 2, 34, 'formula', {color: P.cyan, a: a2});
  safeText(g, 'State 2: [0, 1]', 155, yTrack2 - 42, 22, 'anchor', {
    color: P.cyan,
    a: a2 * tState2,
    minX: 54,
  });

  // Track 2 ticks
  for (const tk of [0, 1, 5, 10, 11]) {
    const tx = xOf(tk);
    g.line([tx, yTrack2 - 6, tx, yTrack2 + 6], P.axis, 1.8, a2 * 0.85, false, false);
    g.text(String(tk), tx, yTrack2 + 48, 20, 'number', {color: P.gloss, a: a2 * 0.85});
  }

  // Highlighted [0, 1] return band on Track 2
  if (tZeroOne > 0.01) {
    const x0 = xOf(0);
    const x1 = xOf(1);
    g.gradRect([x0, yTrack2 - 24, x1 - x0, 48], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.2,
      a: 0.72 * tZeroOne,
      glow: 10,
      main: true,
    });
    const samples2 = [0.14, 0.36, 0.55, 0.72, 0.89];
    for (const v of samples2) {
      drawGlowDot(g, xOf(v), yTrack2, 5.5, P.cyan, {a: tZeroOne, glow: 8, main: true});
    }
  }

  // Rigid vertical global constant rod B = 10.5 spanning BOTH tracks
  if (tFixed > 0.01) {
    const rodY0 = 195;
    const rodY1 = mix(360, 605, Math.max(tState2, tRigid));
    const [goldRodA, coralStressA] = crossfade(tCannot);
    g.line([xBase, rodY0, xBase, rodY1], P.gold, 4.0, tFixed * mix(1, 0.55, coralStressA), false, true, false, 10);
    if (coralStressA > 0.01) {
      // Lower portion turns stressed coral where it misses State 2 completely
      g.line([xBase, 420, xBase, rodY1], P.coral, 4.2, coralStressA, false, true, false, 12);
    }
    g.tex(`B = 10.5`, xBase, 174, 28, 'formula', {
      color: P.gold,
      a: tFixed * goldRodA + tFixed * coralStressA * 0.9,
    });
  }

  // Giant coral error arrow dragging Track 2 into the [-10.5, -9.5] abyss!
  if (tRigid > 0.01) {
    const xMid2 = xOf(0.5);
    const curLeft = mix(xBase, xMid2 + 54, tRigid);
    g.line([xBase - 8, yTrack2 - 52, curLeft, yTrack2 - 52], P.coral, 4.2, tRigid, true, true, false, 12);
    // Dashed drop brackets at xMid2 and xBase
    g.line([xMid2 + 54, yTrack2 - 64, xMid2 + 54, yTrack2 - 36], P.coral, 2, tRigid * 0.8, false, false);
    g.tex(`R_{\\ge t} - 10.5 \\in [-10.5,\\; -9.5]`, (xBase + xMid2) * 0.5, yTrack2 - 86, 28, 'formula', {
      color: P.coral,
      a: tRigid,
    });
    safeText(g, 'Fixed Constant Fails', (xBase + xMid2) * 0.5, yTrack2 + 76, 26, 'anchor', {
      color: P.coral,
      a: tCannot,
      weight: 700,
    });
  }

  // Question prompt at y = 702 (strictly ABOVE y = 770 so (880..1040, 770..885) stays 100% pure black!)
  if (tLetB > 0.01) {
    g.tex(`\\text{How does }\\; \\textcolor{${P.gold}}{B(s_t)} \\;\\text{ unlock variance reduction across all states?}`,
      960, 702, 36, 'question', {color: P.white, a: tLetB, write: 1, glow: 6 * tVarRed});
  }
};

// ===========================================================================
// s14_control_variates_and_scales (frames: 2361)
// The rigid rod splits into two adaptive state pointers B(s^(1)) = 10.5 &
// B(s^(2)) = 0.5, aligning both intervals onto [-0.5, +0.5].
// Right zone: Gaussian PDF variance collapse demonstrating Control Variates.
// ===========================================================================
const s14_control_variates_and_scales: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const tSplit = on(b, 'splitRod', 48);
  const tSub1 = on(b, 'sub105', 46);
  const tCen1 = on(b, 'center1', 54);
  const tSub2 = on(b, 'sub05', 56);
  const tCen2 = on(b, 'center2', 54);
  const tCtrl = on(b, 'ctrlVar', 48);
  const tCut = on(b, 'cutVar', 48);

  // Top Control Variate equation (arrives cleanly at ctrlVar, finishes writing well before stableFrame 2150)
  const [top1Out, top2In] = phaseSwap(on(b, 'ctrlVar', 42));
  if (top1Out > 0.004) {
    g.tex(`\\textcolor{${P.gold}}{B(s^{(1)}) = 10.5}, \\qquad \\textcolor{${P.cyan}}{B(s^{(2)}) = 0.5}`,
      960, 104, 38, 'formula', {color: P.white, a: intro * top1Out, write: 1});
  }
  if (top2In > 0.004) {
    g.tex(`\\hat{g}_{\\text{CV}} = \\hat{g} - \\textcolor{${P.gold}}{B(s_t)}\\,\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)`,
      960, 104, 40, 'formula', {color: P.white, a: top2In, write: on(b, 'ctrlVar', 48, 22)});
  }

  // Left half: Two adaptive state tracks aligning into shared centered band [-0.5, +0.5]
  const axL = 135;
  const axR = 990;
  const xOf = (v: number) => mix(axL, axR, (v + 1.5) / 13.7);
  const y1 = 315;
  const y2 = 570;
  const xCenterTarget = 560; // Shared centered column for [-0.5, +0.5]

  // Shared vertical alignment band [-0.5, +0.5] once centering begins
  const alignA = Math.max(tCen1, tCen2);
  if (alignA > 0.01) {
    g.gradRect([xCenterTarget - 58, 210, 116, 470], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 1.6,
      a: 0.16 * alignA,
      main: true,
    });
    g.line([xCenterTarget, 210, xCenterTarget, 680], P.gold, 2.0, 0.72 * alignA, false, false, true);
    g.tex(`[-0.5,\\; +0.5]`, xCenterTarget, 712, 26, 'formula', {color: P.green, a: alignA});
  }

  // Track 1: s^(1)
  g.line([axL, y1, axR + 14, y1], P.axis, 2.0, intro * 0.85, true, true);
  g.tex(`s^{(1)}`, 86, y1 + 2, 30, 'formula', {color: P.gold, a: intro});

  // Track 1 interval slides from [10, 11] to centered [xCenterTarget - 52, xCenterTarget + 52]
  const t1BandL = mix(xOf(10), xCenterTarget - 52, tCen1);
  const t1BandR = mix(xOf(11), xCenterTarget + 52, tCen1);
  const t1PtrX = mix(xOf(10.5), xCenterTarget, tCen1);
  g.gradRect([t1BandL, y1 - 26, t1BandR - t1BandL, 52], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: 0.78 * intro,
    glow: 8,
    main: true,
  });
  // Upper independent pointer
  const rodGap = mix(0, 46, tSplit);
  g.line([t1PtrX, y1 - 74, t1PtrX, y1 + 88 - rodGap], P.gold, 3.6, intro, false, true, false, 10);
  drawGlowDot(g, t1PtrX, y1 - 74, 6, P.gold, {a: intro, glow: 8, main: false});
  g.tex(`B(s^{(1)}) = 10.5`, t1PtrX, y1 - 102, 24, 'formula', {
    color: P.gold,
    a: intro * mix(0.6, 1, tSub1),
  });

  // Track 2: s^(2)
  g.line([axL, y2, axR + 14, y2], P.axis, 2.0, intro * 0.85, true, true);
  g.tex(`s^{(2)}`, 86, y2 + 2, 30, 'formula', {color: P.cyan, a: intro});

  // Lower pointer glides smoothly from xOf(10.5) to xOf(0.5) at tSub2, then rides with band to xCenterTarget!
  const ptr2Raw = mix(xOf(10.5), xOf(0.5), tSub2);
  const ptr2X = mix(ptr2Raw, xCenterTarget, tCen2);
  const t2BandL = mix(xOf(0), xCenterTarget - 52, tCen2);
  const t2BandR = mix(xOf(1), xCenterTarget + 52, tCen2);
  g.gradRect([t2BandL, y2 - 26, t2BandR - t2BandL, 52], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: 0.78 * intro,
    glow: 8,
    main: true,
  });
  g.line([ptr2X, y2 - 88 + rodGap, ptr2X, y2 + 74], P.cyan, 3.6, intro, false, true, false, 10);
  drawGlowDot(g, ptr2X, y2 + 74, 6, P.cyan, {a: intro, glow: 8, main: false});
  g.tex(`B(s^{(2)}) = 0.5`, ptr2X, y2 + 104, 24, 'formula', {
    color: P.cyan,
    a: tSub2,
  });

  // Right half: Control Variate Dual-Gaussian Variance Collapse PDF
  const pdfA = mix(0.22, 1, tCtrl) * intro;
  const ax = createAxes2D({
    x0: 1120,
    y0: 680,
    x1: 1810,
    y1: 235,
    xRange: [-4, 4],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, ax, {
    a: pdfA,
    xTicks: [-3, 0, 3],
    xFmt: (v) => (v === 0 ? '0' : v > 0 ? `+${v}` : String(v)),
    gridAlpha: 0.12,
    main: true,
  });

  const gauss = (x: number, sigma: number) =>
    Math.exp(-0.5 * (x / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

  // Wide noisy raw gradient estimator distribution (sigma = 1.65)
  const wideScale = 1.65;
  const widePts: Point[] = [[ax.px(-4), ax.py(0)]];
  for (let i = 0; i <= 72; i++) {
    const xv = mix(-4, 4, i / 72);
    widePts.push([ax.px(xv), ax.py(gauss(xv, wideScale) * 1.15)]);
  }
  widePts.push([ax.px(4), ax.py(0)]);
  g.poly(widePts, {fill: P.coral, line: P.coral, st: 0, a: pdfA * 0.24, fillAlpha: 1, main: true});
  drawCurve2D(g, ax, (x) => gauss(x, wideScale) * 1.15, {
    color: P.coral,
    st: 3.0,
    a: pdfA * mix(0.95, 0.55, tCut),
    glow: 6,
    main: true,
  });

  // Sharp collapsed Control Variate distribution (sigma smoothly contracts from 1.65 -> 0.42)
  const cvMorph = clamp(on(b, 'ctrlVar', 90, 20));
  if (cvMorph > 0.01) {
    const sig = mix(1.4, 0.42, cvMorph);
    const cvPts: Point[] = [[ax.px(-4), ax.py(0)]];
    for (let i = 0; i <= 84; i++) {
      const xv = mix(-4, 4, i / 84);
      cvPts.push([ax.px(xv), ax.py(gauss(xv, sig) * 1.05)]);
    }
    cvPts.push([ax.px(4), ax.py(0)]);
    g.poly(cvPts, {fill: P.cyan, fill2: P.green, st: 0, a: cvMorph * 0.30, fillAlpha: 1, main: true});
    drawCurve2D(g, ax, (x) => gauss(x, sig) * 1.05, {
      color: P.green,
      st: 3.8,
      a: cvMorph,
      glow: 12,
      main: true,
    });
  }

  // Exact shared mean vertical dashed golden line
  g.line([ax.px(0), ax.py(0), ax.px(0), ax.py(1.08)], P.gold, 2.2, pdfA * 0.9, false, false, true);
  g.tex(`\\mu = \\nabla_\\theta \\eta(\\theta)`, ax.px(0), ax.py(1.12) - 18, 24, 'formula', {
    color: P.gold,
    a: pdfA,
  });

  safeText(g, 'No Baseline', ax.px(2.4), ax.py(0.32), 22, 'anchor', {
    color: P.coral,
    a: pdfA * 0.9,
  });
  safeText(g, 'Control Variate', ax.px(1.65), ax.py(0.84), 24, 'anchor', {
    color: P.green,
    a: tCtrl * cvMorph,
    weight: 700,
  });
};

// ===========================================================================
// s15_thousand_scale_variance_demo (frames: 2429)
// Notes Footnote 3 (p. 262): R in {1001, 998} (50/50), scores {+z, -z}.
// No baseline: swings +1001z vs -998z (true mean 1.5z drowned!).
// Subtract B = 1000: axis zooms smoothly to [-4, +4]; samples collapse to
// +1z and +2z hugging exact mean +1.5z!
// ===========================================================================
const s15_thousand_scale_variance_demo: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const tFifty = on(b, 'fifty', 44);
  const tZero = on(b, 'zeroScore', 44);
  const tVecZ = on(b, 'vecZ', 44);
  const tNoBase = on(b, 'noBase', 44);
  const tP1001 = on(b, 'plus1001', 46);
  const tM998 = on(b, 'minus998', 46);
  const tMean = on(b, 'mean15', 44);
  const tSub1000 = on(b, 'sub1000', 46);
  const tZoom = on(b, 'shrink', 80); // Smooth scale zoom from +-1100 -> +-3.2
  const tOneTwo = on(b, 'oneTwo', 46);
  const tCollapse = on(b, 'collapse', 44);

  // Top hero formula: swaps cleanly from raw swings to collapsed {+1z, +2z}
  const [f1Out, f2In] = phaseSwap(on(b, 'sub1000', 48));
  if (f1Out > 0.004) {
    g.tex(
      `\\{\\textcolor{${P.green}}{+1001z},\\; \\textcolor{${P.coral}}{-998z}\\} \\quad \\Longrightarrow \\quad \\mu = \\textcolor{${P.gold}}{1.5z}`,
      960,
      106,
      40,
      'formula',
      {color: P.white, a: intro * mix(0.25, 1, tNoBase) * f1Out, write: 1},
    );
  }
  if (f2In > 0.004) {
    g.tex(
      `\\textcolor{${P.gold}}{B = 1000}: \\quad \\{\\textcolor{${P.cyan}}{+1z},\\; \\textcolor{${P.green}}{+2z}\\} \\quad \\Longrightarrow \\quad \\mu = \\textcolor{${P.gold}}{1.5z}`,
      960,
      106,
      40,
      'formula',
      {color: P.white, a: f2In, write: 1},
    );
  }

  // Opening 50/50 setup badges (fade completely to 0 once zoom takes over)
  const setupA = intro * (1 - tZoom);
  if (setupA > 0.01) {
    g.tex(`R_{\\ge t} = 1001 \\; (p=0.5),\\; s = +z`, 490, 210, 26, 'formula', {
      color: P.green,
      a: setupA * tFifty,
    });
    g.tex(`R_{\\ge t} = 998 \\; (p=0.5),\\; s = -z`, 1430, 210, 26, 'formula', {
      color: P.coral,
      a: setupA * tFifty * mix(0.5, 1, tZero),
    });
  }

  // Full-width 1D Vector Ruler along y = 495 (x = 120..1800, origin 0 at cx = 960)
  const axL = 120;
  const axR = 1800;
  const cx = 960;
  const yAxis = 495;

  // Logarithmic/exponentially smooth half-span zoom: 1120 -> 3.0
  // Using log interpolation so every frame's relative scale speed is buttery smooth (< 25px/frame)!
  const halfSpan = Math.exp(mix(Math.log(1120), Math.log(3.0), tZoom));
  const xOf = (val: number) => cx + (val / halfSpan) * (axR - cx);

  // Main ruler line & origin 0 vertical tick
  g.line([axL, yAxis, axR, yAxis], P.gloss, 2.6, intro * 0.9, false, true);
  g.line([cx, yAxis - 175, cx, yAxis + 175], P.axis, 1.8, intro * 0.65, false, true, true);
  g.text('0', cx, yAxis + 202, 22, 'number', {color: P.gloss, a: intro * 0.9});

  // Crossfading ruler ticks: macro scale (+-1000, +-500) vs micro scale (-2, -1, +1, +2)
  const [macroTickA, microTickA] = crossfade(tZoom);
  if (macroTickA > 0.01) {
    for (const tk of [-1000, -500, 500, 1000]) {
      const tx = xOf(tk);
      if (tx >= axL && tx <= axR) {
        g.line([tx, yAxis - 10, tx, yAxis + 10], P.gloss, 1.8, intro * macroTickA * 0.85, false, false);
        const lbl = tk > 0 ? `+${tk}z` : `${tk}z`;
        g.text(lbl, tx, yAxis + 34, 21, 'number', {color: P.gloss, a: intro * macroTickA * 0.85});
      }
    }
  }
  if (microTickA > 0.01) {
    for (const tk of [-2, -1, 1, 2]) {
      const tx = xOf(tk);
      if (tx >= axL && tx <= axR) {
        g.line([tx, yAxis - 12, tx, yAxis + 12], P.gloss, 2.0, microTickA * 0.9, false, false);
        const lbl = tk > 0 ? `+${tk}z` : `${tk}z`;
        g.text(lbl, tx, yAxis + 36, 23, 'number', {color: P.gloss, a: microTickA * 0.95});
      }
    }
  }

  // Early unit score vectors (+z and -z) shown around origin before scaling by returns
  const unitA = tVecZ * (1 - tNoBase);
  if (unitA > 0.01) {
    drawHVector(g, cx, cx + 140, yAxis - 55, P.green, {st: 5, a: unitA, t: tVecZ, glow: 10, main: true});
    drawHVector(g, cx, cx - 140, yAxis + 55, P.coral, {st: 5, a: unitA, t: tVecZ, glow: 10, main: true});
    g.tex('+z', cx + 166, yAxis - 55, 28, 'formula', {color: P.green, a: unitA});
    g.tex('-z', cx - 166, yAxis + 55, 28, 'formula', {color: P.coral, a: unitA});
  }

  // Sample 1 vector (upper track y = yAxis - 68):
  // Transitions smoothly in value from +1001 (at raw) -> +1 (at B=1000)
  if (tP1001 > 0.005) {
    const val1 = mix(1001, 1.0, tZoom);
    const xEnd1 = Math.max(axL + 20, Math.min(axR - 20, xOf(val1)));
    const [gA1, cA1] = crossfade(tZoom);
    if (gA1 > 0.01) {
      drawHVector(g, cx, xEnd1, yAxis - 68, P.green, {st: 7, a: tP1001 * gA1, t: tP1001, glow: 14, main: true});
      g.tex(`+1001z`, Math.min(xEnd1 - 24, axR - 90), yAxis - 112, 32, 'formula', {
        color: P.green,
        a: tP1001 * gA1,
        align: 'right',
      });
    }
    if (cA1 > 0.01) {
      drawHVector(g, cx, xEnd1, yAxis - 68, P.cyan, {st: 7, a: cA1, t: 1, glow: 14, main: true});
      g.tex(`+1z`, xEnd1 + 26, yAxis - 68, 34, 'formula', {
        color: P.cyan,
        a: cA1 * tOneTwo,
        align: 'left',
      });
    }
  }

  // Sample 2 vector (lower track y = yAxis + 68):
  // Raw: 998 * (-z) = -998z (coral leftward). After B=1000: (998 - 1000)*(-z) = +2z (green rightward)!
  if (tM998 > 0.005) {
    // Smooth screen-space endpoint interpolation so it glides cleanly across 0 without snapping
    const rawX2 = xOf(-998);
    const colX2 = xOf(2.0);
    const xEnd2 = mix(Math.max(axL + 20, rawX2), Math.min(axR - 20, colX2), tZoom);
    const [corA2, grnA2] = crossfade(tZoom);
    if (corA2 > 0.01) {
      drawHVector(g, cx, xEnd2, yAxis + 68, P.coral, {st: 7, a: tM998 * corA2, t: tM998, glow: 14, main: true});
      g.tex(`-998z`, Math.max(xEnd2 + 24, axL + 90), yAxis + 118, 32, 'formula', {
        color: P.coral,
        a: tM998 * corA2,
        align: 'left',
      });
    }
    if (grnA2 > 0.01) {
      drawHVector(g, cx, xEnd2, yAxis + 68, P.green, {st: 7, a: grnA2, t: 1, glow: 14, main: true});
      g.tex(`+2z`, xEnd2 + 26, yAxis + 68, 34, 'formula', {
        color: P.green,
        a: grnA2 * tOneTwo,
        align: 'left',
      });
    }
  }

  // Golden true mean needle at +1.5z (tiny near 0 on +-1000 scale, rises clearly between +1z and +2z on zoom!)
  if (tMean > 0.01) {
    const xMean = xOf(1.5);
    g.line([xMean, yAxis - 140, xMean, yAxis + 140], P.gold, 3.2, tMean, false, true, true, 12);
    drawGlowDot(g, xMean, yAxis, 9, P.gold, {a: tMean, glow: 14, main: true});
    g.tex(`\\text{Mean} = 1.5z`, xMean, yAxis - 170, 28, 'formula', {
      color: P.gold,
      a: tMean,
    });
  }

  // Bottom Variance Collapse Readout Bar (y = 755..820)
  const varBarA = Math.max(tNoBase, tMean, tSub1000);
  if (varBarA > 0.01) {
    const barL = 320;
    const barMaxW = 1280;
    const barY = 768;
    // Shrinks dramatically from full width (~10^6) down to a tiny emerald sliver (0.25)
    const curW = mix(barMaxW * tNoBase, 24, tZoom);
    const [redVarA, grnVarA] = crossfade(tZoom);
    g.rect([barL, barY, barMaxW, 26], P.axis, 1.5, varBarA * 0.45, true);
    if (redVarA > 0.01 && curW > 2) {
      g.gradRect([barL, barY, curW, 26], P.orange, P.coral, {
        dir: 'x',
        line: P.coral,
        st: 1.5,
        a: varBarA * redVarA * 0.85,
        glow: 8,
        main: true,
      });
    }
    if (grnVarA > 0.01) {
      g.gradRect([barL, barY, curW, 26], P.cyan, P.green, {
        dir: 'x',
        line: P.green,
        st: 1.5,
        a: varBarA * grnVarA * 0.95,
        glow: 12,
        main: true,
      });
    }
    safeText(g, 'Variance', barL - 22, barY + 13, 22, 'anchor', {
      color: P.gloss,
      a: varBarA,
      align: 'right',
    });
    const [v1Out, v2In] = phaseSwap(tZoom);
    if (v1Out > 0.01) {
      g.tex(`\\approx 10^6\\,\\|z\\|^2`, barL + barMaxW + 24, barY + 14, 24, 'formula', {
        color: P.coral,
        a: varBarA * v1Out,
        align: 'left',
      });
    }
    if (v2In > 0.01) {
      g.tex(`0.25\\,\\|z\\|^2 \\;\\; (4\\times 10^6\\times \\text{ lower})`, barL + 44, barY + 56, 26, 'formula', {
        color: P.green,
        a: v2In * mix(0.75, 1, tCollapse),
        align: 'left',
      });
    }
  }
};

export const act2Part1: Record<string, Draw> = {
  s11_shifted_rewards_paradox,
  s12_centered_advantage_clarity,
  s13_state_dependent_baseline_question,
  s14_control_variates_and_scales,
  s15_thousand_scale_variance_demo,
};
