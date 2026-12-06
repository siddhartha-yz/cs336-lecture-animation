// MOPD Scenes 4-6: Muon β=0.95 Overshoot Question (Fig 18), Gradient Decomp (Eq 35), Nesterov (Eq 36).
// Pure 3Blue1Brown aesthetic: razor-sharp matte curves & vectors directly on #000000, glow=0, zero cards/headers.
import {
  Clock,
  P,
  Stage,
  XY,
  along,
  arc,
  axisL,
  cite,
  clamp,
  col,
  dimTo,
  ease,
  ink,
  matteBox,
  matteDot,
  mix,
  mono,
  plotCurve,
  ramp,
  surround,
  trace,
} from './kit';

// ── s04: muon_095_overshoot_question (1941f + 180f hold, stableFrames=[907, 1650])
// Note: NO b.exit — stays frozen through 180f post-voice countdown at (960, 831)!
export function muonOvershootQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  cite(g, 'Fig 18', intro, 1810, 72);

  // Beats synced to Cloud STT words (all tex writes complete well before stableFrame 907).
  const sftIn = ramp(f, 36, 48);
  const sftCurveT = ramp(f, 380, 340);
  const sftBetaW = ramp(f, 120, 44); // done at 164 << 907

  const mopdIn = ramp(f, 800, 52);
  const mopdBetaW = ramp(f, 828, 44); // done at 872 < 907
  const mopdCurveT = ramp(f, 1050, 340);
  const trapT = ramp(f, 1360, 86);
  const qT = ramp(f, 1578, 48);

  // Subtle spotlight dimming: left plot softens gracefully once right MOPD surprise takes focus.
  const leftDim = dimTo(1 - 0.82 * mopdIn, 0.28);
  const rightA = intro * Math.max(0.24 * sftIn, mopdIn);

  // ── Left: Offline SFT (Muon β = 0.95) directly on pure black (p2_05.png side-by-side style).
  const leftBox = [180, 264, 670, 396] as const;
  ink(g, 'Offline SFT', 515, 136, 32, intro * sftIn * leftDim, P.white, 'center', 'anchor', 700);
  g.tex(`\\text{Muon}\\;${col(P.cyan, '\\beta = 0.95')}`, 515, 190, 28, 'formula', {
    a: intro * sftIn * leftDim,
    write: sftBetaW,
  });

  axisL(g, leftBox, intro * sftIn * leftDim, {gridY: 4, main: true});
  ink(g, 'Loss', 162, 280, 20, intro * sftIn * leftDim * 0.72, P.gloss, 'right', 'gloss');
  ink(g, 'Steps', 850, 694, 20, intro * sftIn * leftDim * 0.65, P.gloss, 'right', 'gloss');

  const sftPts = plotCurve(leftBox, u => 0.14 + 0.74 * Math.exp(-3.1 * u) + 0.015 * Math.sin(u * 11) * Math.exp(-2 * u), 72);
  const sftDrawn = trace(sftPts, sftCurveT);
  if (sftDrawn.length >= 2) {
    g.path(sftDrawn, P.cyan, 3.2, intro * sftIn * leftDim, true);
    const tip = sftDrawn[sftDrawn.length - 1];
    matteDot(g, tip[0], tip[1], 5.5, P.cyan, intro * sftIn * leftDim, {ring: P.white, ringSt: 1.2});
  }
  // Cleanly centered between y=462 and y=561 gridlines, well above curve (y~574).
  ink(g, 'Smooth & Stable', 670, 514, 22, intro * ramp(f, 700, 44) * leftDim, P.cyan, 'center', 'gloss');

  // ── Right: On-Policy MOPD (Same β = 0.95) — Fig 18 early plunge & flat -0.060 trap.
  const rightBox = [1070, 264, 670, 396] as const;
  ink(g, 'On-Policy MOPD', 1405, 136, 32, rightA, P.white, 'center', 'anchor', 700);
  g.tex(`\\text{Same}\\;${col(P.coral, '\\beta = 0.95')}`, 1405, 190, 28, 'formula', {
    a: intro * mopdIn,
    write: mopdBetaW,
  });

  axisL(g, rightBox, rightA, {gridY: 4, main: true});
  ink(g, 'Reward / Gap', 1052, 280, 20, rightA * 0.72, P.gloss, 'right', 'gloss');
  ink(g, 'Steps', 1740, 694, 20, rightA * 0.65, P.gloss, 'right', 'gloss');

  // Fig 18 plateau reference at v = 0.24 (-0.060) and nominal higher target at v = 0.74 (-0.048).
  const trapY = rightBox[1] + (1 - 0.24) * rightBox[3];
  const mopdPts = plotCurve(
    rightBox,
    u => {
      // Plunges steeply out of the gate then gets stuck flat at -0.060.
      const drop = 0.24 + 0.58 * Math.exp(-11.5 * u);
      const jitter = 0.012 * Math.sin(u * 29) * Math.exp(-3.5 * u);
      return drop + jitter;
    },
    80,
  );
  const mopdDrawn = trace(mopdPts, mopdCurveT);
  if (mopdDrawn.length >= 2) {
    g.path(mopdDrawn, P.coral, 3.4, intro * mopdIn, true);
    const tip = mopdDrawn[mopdDrawn.length - 1];
    matteDot(g, tip[0], tip[1], 6, P.coral, intro * mopdIn, {ring: P.white, ringSt: 1.3});
  }

  // Flat -0.060 trap dashed hairline, coordinate drop-line, crisp 1.5px gold SurroundingRectangle & readout.
  if (trapT > 0.005) {
    g.line([rightBox[0], trapY, mix(rightBox[0], rightBox[0] + rightBox[2], trapT), trapY], P.coral, 1.5, intro * trapT * 0.75, false, false, true);
    const elbowX = rightBox[0] + rightBox[2] * 0.26;
    g.line([elbowX, trapY + 6, elbowX, rightBox[1] + rightBox[3]], P.gold, 1.3, intro * trapT * 0.55, false, false, true);
    surround(g, [elbowX, trapY - 16, rightBox[0] + rightBox[2] - elbowX, 32], P.gold, intro * trapT * 0.68, {st: 1.5});
    mono(g, '-0.060', rightBox[0] + rightBox[2] + 16, trapY, 22, intro * trapT, P.coral, 'left', 700);
    ink(g, 'Trapped Plateau', 1480, trapY - 38, 21, intro * trapT * 0.9, P.coral, 'center', 'gloss');
  }

  // Quiet golden '?' floating cleanly in right open space + concise question line well above countdown at (960, 831).
  if (qT > 0.005) {
    ink(g, '?', 1525, 405, 86, intro * qT * 0.92, P.gold, 'center', 'question', 700);
    ink(g, 'Why does high momentum backfire inside Muon?', 960, 744, 29, intro * qT, P.gold, 'center', 'question', 700);
  }
}

// ── s05: gradient_decomp_bias_amp_eq35_reveal (2059f, stableFrames=[972, 1750])
export function gradientDecompBiasAmp(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  cite(g, 'Eq 35', intro, 1810, 72);

  // Beats aligned to Cloud STT (all tex writes avoid stableFrames 972 and 1750).
  const eqW = ramp(f, 30, 46); // done at 76 << 972
  const nsIn = ramp(f, 420, 54);
  const sigW = ramp(f, 460, 42); // done at 502 << 972
  const suppressT = ramp(f, 678, 210); // β=0.95 shrinks isotropic noise ξ_s
  const ampT = ramp(f, 955, 165); // NS stretches exposed bias μ_bias to unit length 1
  const walkIn = ramp(f, 1140, 56);
  const walk95T = ramp(f, 1180, 170);
  const walk80T = ramp(f, 1360, 210);
  const betaArrowW = ramp(f, 1340, 44); // done at 1384 << 1750
  const measT = ramp(f, 1640, 72); // done at 1712 < 1750

  // Spotlight balance between left vector proof and right 100-step random-walk verification.
  const leftDim = dimTo(1 - 0.72 * walkIn, 0.26);
  const rightDim = dimTo(walkIn, 0.24);

  // Centered hero Eq 35 floating cleanly on pure black.
  g.tex(`g_s = ${col(P.cyan, '\\mu_s^{\\mathrm{signal}}')} + ${col(P.coral, '\\mu_s^{\\mathrm{bias}}')} + ${col(P.gloss, '\\xi_s')}`, 960, 108, 38, 'formula', {a: intro, write: eqW});
  ink(g, '信号 + 系统偏置 + 各向同性噪声', 960, 158, 21, intro * ramp(f, 180, 42) * 0.72, P.gloss, 'center', 'gloss');

  // ── Left: Matte Vector Field + Unit Circle (Newton-Schulz σ_i → 1).
  const cx = 505;
  const cy = 514;
  const R = 178;

  // Quiet orthogonal axes & dashed unit circle.
  g.line([cx - R - 26, cy, cx + R + 26, cy], P.axis, 1.1, intro * leftDim * 0.34, false, true);
  g.line([cx, cy - R - 26, cx, cy + R + 26], P.axis, 1.1, intro * leftDim * 0.34, false, true);
  g.path(arc(cx, cy, R, 0, Math.PI * 2, 72), P.gold, 1.6, intro * leftDim * mix(0.24, 0.75, nsIn), true, true);
  g.tex(`\\sigma_i \\to ${col(P.gold, '1')}`, cx + R + 16, cy - R + 26, 25, 'formula', {
    a: intro * nsIn * leftDim,
    write: sigW,
    align: 'left',
  });
  ink(g, 'Newton–Schulz', cx + R + 16, cy - R + 58, 20, intro * nsIn * leftDim * 0.72, P.gloss, 'left', 'gloss');

  // Cloud of isotropic noise vectors ξ_s spaced cleanly away from signal & bias label corridors.
  const noiseScale = mix(0.74, 0.14, suppressT);
  const noiseAngles = [0.44, 1.08, 1.78, 2.66, 3.38, 4.56, 5.18];
  for (let i = 0; i < noiseAngles.length; i++) {
    const q = noiseAngles[i] + 0.06 * Math.sin(f * 0.025 + i);
    const len = R * noiseScale * (0.78 + 0.22 * Math.sin(i * 1.9));
    const nx = cx + len * Math.cos(q);
    const ny = cy + len * Math.sin(q);
    g.line([cx, cy, nx, ny], P.gloss, 1.5, intro * leftDim * mix(0.75, 0.24, suppressT), true);
  }
  g.tex(col(P.gloss, '\\xi_s'), cx - 122, cy + 128, 24, 'formula', {
    a: intro * leftDim * mix(0.92, 0.35, suppressT),
  });

  // Clean task signal vector μ_signal (cyan, steady upward-left).
  const sigAngle = -Math.PI * 0.72;
  const sigLen = R * 0.84;
  g.line([cx, cy, cx + sigLen * Math.cos(sigAngle), cy + sigLen * Math.sin(sigAngle)], P.cyan, 3.2, intro * leftDim, true, true);
  g.tex(col(P.cyan, '\\mu_s^{\\mathrm{signal}}'), cx - 124, cy - 134, 24, 'formula', {a: intro * leftDim, align: 'right'});

  // Weak systematic bias vector μ_bias (coral) — exposed as noise shrinks, then stretched to unit length 1!
  const biasAngle = -0.26;
  const biasLen = R * mix(0.24, 1.0, ampT);
  const bx = cx + biasLen * Math.cos(biasAngle);
  const by = cy + biasLen * Math.sin(biasAngle);
  if (ampT > 0.08) {
    // Crisp dashed projection drop-line to horizontal axis (strictly clear of label to the right).
    g.line([bx, by + 7, bx, cy], P.coral, 1.3, intro * ampT * leftDim * 0.52, false, false, true);
  }
  g.line([cx, cy, bx, by], P.coral, mix(2.6, 4.0, ampT), intro * leftDim, true, true);
  matteDot(g, bx, by, mix(4, 6.2, ampT), P.coral, intro * leftDim, {ring: P.white, ringSt: 1.2});
  g.tex(col(P.coral, '\\mu_s^{\\mathrm{bias}}'), bx + 18, by - 22, 24, 'formula', {a: intro * leftDim, align: 'left'});

  // Label below left unit circle explaining the regime.
  ink(
    g,
    'β = 0.95 suppresses noise → bias amplified to 1',
    cx,
    744,
    21,
    intro * ramp(f, 880, 44) * leftDim,
    P.coral,
    'center',
    'gloss',
  );

  // ── Right: 100-Step Pure-Noise Random Walk & 0.466× vs 0.464× across 64 Router Layers.
  const walkBox = [1040, 290, 690, 292] as const;
  axisL(g, walkBox, intro * rightDim, {gridY: 3, main: true});
  ink(g, '100-Step Drift', 1040, 264, 22, intro * rightDim * 0.85, P.white, 'left', 'anchor', 700);
  g.tex(`${col(P.coral, '\\beta=0.95')} \\to ${col(P.gold, '\\beta=0.80')}`, 1730, 264, 22, 'formula', {
    a: intro * walkIn,
    write: betaArrowW,
    align: 'right',
  });

  // Deterministic smooth 100-step correlated random walk profile.
  const walkFn = (u: number) =>
    0.16 +
    0.66 * Math.pow(u, 0.78) +
    0.055 * Math.sin(u * 13) +
    0.03 * Math.cos(u * 27);
  const walk95 = plotCurve(walkBox, u => clamp(walkFn(u)), 80);
  const walk80 = plotCurve(walkBox, u => clamp(0.16 + (walkFn(u) - 0.16) * 0.466), 80);

  const w95Drawn = trace(walk95, walk95T);
  if (w95Drawn.length >= 2) {
    g.path(w95Drawn, P.coral, 3.0, intro * rightDim * mix(0.85, 0.45, walk80T), true);
    const end95 = w95Drawn[w95Drawn.length - 1];
    matteDot(g, end95[0], end95[1], 5, P.coral, intro * rightDim);
    mono(g, '1.000×', end95[0] + 12, end95[1], 20, intro * rightDim * ramp(f, 1300, 32), P.coral, 'left', 700);
  }
  const w80Drawn = trace(walk80, walk80T);
  if (w80Drawn.length >= 2) {
    g.path(w80Drawn, P.gold, 3.2, intro * rightDim, true);
    const end80 = w80Drawn[w80Drawn.length - 1];
    matteDot(g, end80[0], end80[1], 5.5, P.gold, intro * rightDim, {ring: P.white, ringSt: 1.2});
    mono(g, '0.466×', end80[0] + 12, end80[1], 20, intro * rightDim * ramp(f, 1500, 32), P.gold, 'left', 700);
  }

  // Bottom right: ultra-clean proportional comparison bars (0.466× Predicted vs 0.464× Measured across 64 layers).
  const compA = intro * ramp(f, 1460, 48);
  if (compA > 0.005) {
    const bx0 = 1040;
    const maxW = 540;
    // Predicted bar (0.466×)
    ink(g, 'Predicted', bx0, 650, 21, compA * 0.85, P.gloss, 'left', 'gloss');
    matteBox(g, [bx0 + 132, 634, maxW * 0.466 * ramp(f, 1480, 48), 30], P.gold, compA, {
      line: P.white,
      st: 1.2,
      fillAlpha: 0.86,
      main: true,
    });
    mono(g, '0.466×', bx0 + 148 + maxW * 0.466, 650, 24, compA, P.gold, 'left', 700);

    // Measured bar (0.464× across 64 router layers)
    const mA = intro * measT;
    ink(g, '64 Layers', bx0, 706, 21, mA * 0.9, P.white, 'left', 'anchor', 700);
    matteBox(g, [bx0 + 132, 690, maxW * 0.464 * measT, 30], P.green, mA, {
      line: P.white,
      st: 1.2,
      fillAlpha: 0.86,
      main: true,
    });
    mono(g, '0.464×', bx0 + 148 + maxW * 0.464, 706, 24, mA, P.green, 'left', 700);
    surround(g, [bx0 - 12, 622, 520, 108], P.gold, mA * 0.65, {st: 1.5});
    ink(g, '理论预测与 64 层路由实测吻合', bx0, 756, 20, mA * 0.78, P.gloss, 'left', 'gloss');
  }
}

// ── s06: async_overshoot_and_nesterov_eq36 (2341f, stableFrames=[1089, 1990]) ─
export function asyncOvershootAndNesterov(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  cite(g, 'Eq 36 · Fig 18', intro, 1810, 72);

  // Beats synced to Cloud STT (all tex writes avoid stableFrames 1089 & 1990).
  const valleyIn = ramp(f, 24, 48);
  const roll95 = ramp(f, 140, 340); // coral ball overshoots ridge into -0.060 trap
  const eq36W = ramp(f, 726, 46); // done at 772 << 1089
  const eq36A = intro * ramp(f, 726, 36);
  const barsIn = ramp(f, 1060, 56);
  const hi80 = ramp(f, 1140, 46);
  const roll80 = ramp(f, 1580, 260); // gold ball settles cleanly in -0.048 valley
  const hi50 = ramp(f, 1996, 48);

  const leftDim = dimTo(1 - 0.48 * hi80 + 0.48 * ramp(f, 1560, 42) - 0.35 * hi50, 0.46);
  const rightDim = dimTo(barsIn, 0.28);

  // Centered hero Eq 36 floating cleanly on pure black.
  g.tex(`u_s = ${col(P.gold, '(1 - \\beta^2)')}\\,${col(P.cyan, 'g_s')} + ${col(P.purple, '\\beta^2')}\\,m_{s-1}`, 960, 112, 38, 'formula', {a: eq36A, write: eq36W});
  // Thin gold Manim SurroundingRectangle spotlighting (1 - β²) when lookahead leverage is discussed.
  const boxA = intro * ramp(f, 940, 36) * (1 - 0.55 * hi50);
  if (boxA > 0.005) {
    surround(g, [822, 74, 148, 72], P.gold, boxA * 0.85, {st: 1.6});
  }
  ink(g, 'Nesterov Lookahead · 当步梯度杠杆', 960, 168, 21, eq36A * 0.72, P.gloss, 'center', 'gloss');

  // ── Left: Clean matte double-well potential valley directly on pure black.
  const vBox = [160, 286, 760, 396] as const;
  // Potential profile V(u): left good basin (-0.048) at u = 0.34, central ridge at u = 0.54, right trap (-0.060) at u = 0.79.
  const potY = (u: number) => {
    const goodWell = -0.34 * Math.exp(-(((u - 0.34) / 0.14) ** 2));
    const ridge = 0.24 * Math.exp(-(((u - 0.55) / 0.10) ** 2));
    const badWell = -0.44 * Math.exp(-(((u - 0.80) / 0.13) ** 2));
    const walls = 0.46 * Math.pow(Math.max(0, 0.18 - u) * 5.2, 2) + 0.38 * Math.pow(Math.max(0, u - 0.90) * 7.0, 2);
    return clamp(0.56 + goodWell + ridge + badWell + walls);
  };
  const valleyPts = plotCurve(vBox, potY, 96);

  // Subtle matte fill under the valley contour + razor-sharp white ridge curve.
  const fillPts: XY[] = [
    ...valleyPts,
    [vBox[0] + vBox[2], vBox[1] + vBox[3]],
    [vBox[0], vBox[1] + vBox[3]],
  ];
  g.poly(fillPts, {fill: P.axis, fillAlpha: 0.14, st: 0, a: intro * valleyIn * leftDim, main: true});
  g.path(valleyPts, P.white, 2.4, intro * valleyIn * leftDim * 0.88, true);

  // Basin labels floating cleanly below the two wells + crisp dashed coordinate projection hairlines.
  const goodPt = along(valleyPts, 0.34);
  const trapPt = along(valleyPts, 0.80);
  const vBottom = vBox[1] + vBox[3];
  g.line([goodPt[0], goodPt[1] + 6, goodPt[0], vBottom], P.green, 1.3, intro * valleyIn * leftDim * 0.52, false, false, true);
  g.line([trapPt[0], trapPt[1] + 6, trapPt[0], vBottom], P.coral, 1.3, intro * valleyIn * leftDim * 0.52, false, false, true);
  mono(g, '-0.048', goodPt[0], 714, 24, intro * valleyIn * leftDim, P.green, 'center', 700);
  ink(g, 'Healthy Basin', goodPt[0], 746, 20, intro * valleyIn * leftDim * 0.78, P.green, 'center', 'gloss');
  mono(g, '-0.060', trapPt[0], 714, 24, intro * valleyIn * leftDim, P.coral, 'center', 700);
  ink(g, 'OOD Trap', trapPt[0], 746, 20, intro * valleyIn * leftDim * 0.78, P.coral, 'center', 'gloss');

  // Coral β = 0.95 ball: rolls down left slope, overshoots ridge, trapped in right basin!
  const u95 = mix(0.11, 0.80, ease(roll95)) + 0.025 * Math.sin(roll95 * 14) * (1 - roll95);
  const p95 = along(valleyPts, clamp(u95));
  // Faint dotted trail behind coral ball.
  const trail95 = trace(valleyPts.slice(Math.floor(0.11 * 96)), clamp((u95 - 0.11) / 0.89));
  if (trail95.length >= 2) {
    g.path(trail95, P.coral, 2.0, intro * valleyIn * leftDim * 0.55, false, true);
  }
  matteDot(g, p95[0], p95[1] - 10, 10, P.coral, intro * valleyIn * leftDim, {ring: P.white, ringSt: 1.5, main: true});
  g.tex(col(P.coral, '\\beta=0.95'), p95[0], p95[1] - 34, 22, 'formula', {a: intro * valleyIn * leftDim});

  // Gold β = 0.80 ball: starts on left slope, brakes smoothly and settles cleanly at -0.048!
  if (roll80 > 0.005) {
    const u80 = mix(0.11, 0.34, ease(roll80)) + 0.022 * Math.sin(roll80 * 11) * (1 - roll80);
    const p80 = along(valleyPts, clamp(u80));
    matteDot(g, p80[0], p80[1] - 10, 10.5, P.gold, intro * ramp(f, 1570, 26), {ring: P.white, ringSt: 1.6, main: true});
    g.tex(col(P.gold, '\\beta=0.80'), p80[0], p80[1] - 36, 22, 'formula', {a: intro * ramp(f, 1570, 26)});
  }

  // ── Right: Clean proportional matte bars (1 - β² fresh weight & variance energy).
  const rx = 1070;
  const barW = 500;
  ink(g, 'Fresh Gradient Leverage', rx, 286, 25, intro * rightDim, P.white, 'left', 'anchor', 700);
  ink(g, 'Linear Weight (1 − β²)   /   Variance Energy', rx, 320, 20, intro * rightDim * 0.68, P.gloss, 'left', 'gloss');

  const rows = [
    {
      y: 382,
      beta: '\\beta=0.95',
      wt: 0.0975,
      va: 0.186,
      wtTxt: '9.8%',
      vaTxt: '19% var',
      color: P.coral,
      active: 1 - 0.72 * hi80,
      note: 'Trapped −0.060',
    },
    {
      y: 506,
      beta: '\\beta=0.80',
      wt: 0.36,
      va: 0.74,
      wtTxt: '36%',
      vaTxt: '74% var',
      color: P.gold,
      active: hi80 * (1 - 0.52 * hi50),
      note: 'Lifts to −0.048',
    },
    {
      y: 630,
      beta: '\\beta=0.50',
      wt: 0.75,
      va: 0.964,
      wtTxt: '75%',
      vaTxt: '96.4% var',
      color: P.purple,
      active: hi50,
      note: 'No extra lift',
    },
  ];

  // Gliding 1.5px gold SurroundingRectangle tracking the active β regime smoothly.
  if (barsIn > 0.01) {
    const activeY = mix(mix(rows[0].y, rows[1].y, hi80), rows[2].y, hi50);
    surround(g, [rx - 14, activeY - 14, barW + 178, 104], P.gold, intro * barsIn * 0.72, {st: 1.5});
  }

  // Subtle vertical 100% end-of-track reference tick (strictly clear of all right-hand numeric readouts).
  g.line([rx + barW, 396, rx + barW, 712], P.axis, 1.1, intro * rightDim * 0.28, false, false, true);

  for (const row of rows) {
    const a = intro * rightDim * dimTo(row.active, 0.24);
    g.tex(col(row.color, row.beta), rx, row.y + 8, 24, 'formula', {a, align: 'left'});
    ink(g, row.note, rx + 126, row.y + 8, 20, a * 0.85, row.color, 'left', 'gloss');

    // Two thin stacked matte bars: top = linear weight, bottom = variance energy (clean 1px white strokes).
    const bx = rx;
    const by1 = row.y + 30;
    const by2 = row.y + 56;
    // Background quiet track hairline stops cleanly at bx + barW (readout column sits to the RIGHT at bx + barW + 18).
    g.line([bx, by1 + 10, bx + barW, by1 + 10], P.axis, 1, a * 0.30);
    g.line([bx, by2 + 10, bx + barW, by2 + 10], P.axis, 1, a * 0.30);

    matteBox(g, [bx, by1, barW * row.wt, 20], P.cyan, a, {line: P.white, st: 1.1, fillAlpha: 0.84, main: true});
    mono(g, row.wtTxt, bx + barW + 18, by1 + 10, 20, a, P.cyan, 'left', 700);

    matteBox(g, [bx, by2, barW * row.va, 20], row.color, a, {line: P.white, st: 1.1, fillAlpha: 0.84, main: true});
    mono(g, row.vaTxt, bx + barW + 18, by2 + 10, 20, a, row.color, 'left', 700);
  }
}
