// MOPD Scenes 4-6: Muon β=0.95 Overshoot Question (Fig 18), 3D Gradient Decomp (Eq 35), 3D Double-Well Nesterov (Eq 36).
// Refined 3Blue1Brown Cinema: signature 3D mathematical stages + adjacent-hue gradients on #000000, zero rect/text glow, zero cards/headers.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  P,
  Stage,
  XY,
  axisL,
  cite,
  clamp,
  col,
  dimTo,
  gradBox,
  ink,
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
    const sftBaseY = leftBox[1] + leftBox[3];
    const sftFill: XY[] = [...sftDrawn, [sftDrawn[sftDrawn.length - 1][0], sftBaseY], [sftDrawn[0][0], sftBaseY]];
    g.poly(sftFill, {fill: P.lightCyan, fill2: P.blue, st: 0, a: intro * sftIn * leftDim, fillAlpha: 0.13, main: false});
    g.path(sftDrawn, P.cyan, 3.2, intro * sftIn * leftDim, true);
    const tip = sftDrawn[sftDrawn.length - 1];
    matteDot(g, tip[0], tip[1], 5.8, P.cyan, intro * sftIn * leftDim, {ring: P.white, ringSt: 1.2, glow: 5, core: true});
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
    const mopdBaseY = rightBox[1] + rightBox[3];
    const mopdFill: XY[] = [...mopdDrawn, [mopdDrawn[mopdDrawn.length - 1][0], mopdBaseY], [mopdDrawn[0][0], mopdBaseY]];
    g.poly(mopdFill, {fill: P.coral, fill2: P.orange, st: 0, a: intro * mopdIn, fillAlpha: 0.14, main: false});
    g.path(mopdDrawn, P.coral, 3.4, intro * mopdIn, true);
    const tip = mopdDrawn[mopdDrawn.length - 1];
    matteDot(g, tip[0], tip[1], 6.2, P.coral, intro * mopdIn, {ring: P.white, ringSt: 1.3, glow: 5, core: true});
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

  // ── Left: Signature 3D Newton–Schulz Singular-Value Chamber (cleanly framed, zero label line-hits).
  const cx = 505;
  const cy = 486;
  const cam = makeCam3D({
    yaw: -0.60 + 0.055 * Math.sin(f / 220),
    pitch: 0.34,
    dist: 5.3,
    cx,
    cy,
    scale: 520,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.34, 1.34],
    yRange: [-1.34, 1.34],
    z: -1.14,
    stepX: 0.67,
    stepY: 0.67,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * leftDim * 0.22,
    borderAlpha: intro * leftDim * 0.44,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.18, 1.18],
    yRange: [-1.18, 1.18],
    zRange: [-1.02, 1.16],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * leftDim * 0.56,
    st: 1.5,
    main: true,
  });

  // Translucent 3D Unit Singular-Value Shell (σ_i → 1) + dashed golden equatorial ring.
  if (nsIn > 0.005) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)] as Vec3,
      [0, 2 * Math.PI],
      [-Math.PI * 0.42, Math.PI * 0.42],
      {
        nu: 18,
        nv: 10,
        color: P.blue,
        color2: P.lightCyan,
        wireColor: P.lightCyan,
        wireSt: 0.52,
        a: intro * nsIn * leftDim * 0.17,
        shadeStrength: 0.52,
        main: true,
      },
    );
    const eqRing: Vec3[] = Array.from({length: 49}, (_, k) => {
      const a = (k / 48) * 2 * Math.PI;
      return [Math.cos(a), Math.sin(a), 0];
    });
    drawCurve3D(g, cam, eqRing, P.gold, {st: 1.8, a: intro * nsIn * leftDim * 0.72, dashed: true, main: true});
  }

  // Labels placed cleanly OUTSIDE the 3D grid/axis footprint (zero line-hits!).
  g.tex(`\\sigma_i \\to ${col(P.gold, '1')}`, 742, 286, 25, 'formula', {
    a: intro * nsIn * leftDim,
    write: sigW,
    align: 'left',
  });
  ink(g, 'Newton–Schulz', 742, 318, 20, intro * nsIn * leftDim * 0.74, P.gloss, 'left', 'gloss');

  const origin2 = cam.project([0, 0, 0]);

  // 3D isotropic noise cloud ξ_s: shrinks sharply under β=0.95 heavy EMA smoothing.
  const noiseRad = mix(0.84, 0.20, suppressT);
  for (let i = 0; i < 12; i++) {
    const phi = (i / 12) * 2 * Math.PI + f * 0.003;
    const elev = Math.sin(i * 2.3) * 0.62;
    const tip = cam.project([
      noiseRad * Math.cos(elev) * Math.cos(phi),
      noiseRad * Math.cos(elev) * Math.sin(phi),
      noiseRad * Math.sin(elev),
    ]);
    g.line([origin2.x, origin2.y, tip.x, tip.y], P.gloss, 1.4, intro * leftDim * mix(0.68, 0.24, suppressT), false);
    matteDot(g, tip.x, tip.y, 3.2, P.gloss, intro * leftDim * mix(0.76, 0.30, suppressT));
  }
  g.tex(col(P.gloss, '\\xi_s'), 278, 624, 24, 'formula', {
    a: intro * leftDim * mix(0.92, 0.38, suppressT),
    align: 'right',
  });

  // 3D task signal vector μ_s^signal (cyan, upper-left).
  const sigTip = cam.project([-0.82, 0.24, 0.56]);
  g.line([origin2.x, origin2.y, sigTip.x, sigTip.y], P.cyan, 3.2, intro * leftDim, true, true);
  matteDot(g, sigTip.x, sigTip.y, 4.8, P.cyan, intro * leftDim, {ring: P.white, ringSt: 1.1});
  g.tex(col(P.cyan, '\\mu_s^{\\mathrm{signal}}'), 312, 324, 24, 'formula', {a: intro * leftDim, align: 'right'});

  // 3D weak systematic bias vector μ_s^bias (coral) — exposed as noise shrinks, stretched to unit shell σ ≈ 1!
  const biasLen = mix(0.28, 1.02, ampT);
  const biasTip = cam.project([0.92 * biasLen, -0.22 * biasLen, 0.28 * biasLen]);
  g.line([origin2.x, origin2.y, biasTip.x, biasTip.y], P.coral, mix(2.6, 4.2, ampT), intro * leftDim, true, true);
  matteDot(g, biasTip.x, biasTip.y, mix(4.5, 7.0, ampT), P.coral, intro * leftDim, {
    ring: P.white,
    ringSt: 1.3,
    glow: 6 * ampT,
    core: ampT > 0.3,
  });
  g.tex(col(P.coral, '\\mu_s^{\\mathrm{bias}}'), 742, 456, 24, 'formula', {a: intro * leftDim, align: 'left'});

  // 3D correlated random-walk drift spiral emerging as bias amplifies.
  const driftT = ramp(f, 1080, 120);
  if (driftT > 0.005) {
    const driftPts: Vec3[] = Array.from({length: 32}, (_, k) => {
      const u = (k / 31) * driftT;
      return [
        0.38 + 0.72 * u,
        -0.18 + 0.16 * Math.sin(u * 9),
        0.14 + 0.22 * Math.cos(u * 7) * u,
      ];
    });
    drawCurve3D(g, cam, driftPts, P.orange, {st: 2.6, a: intro * driftT * leftDim * 0.85});
  }

  // Label cleanly below the 3D chamber explaining the regime.
  ink(
    g,
    'β = 0.95 suppresses noise → bias amplified to 1',
    cx,
    746,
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

  // Bottom right: luminous adjacent-hue comparison bars (0.466× Predicted vs 0.464× Measured across 64 layers).
  const compA = intro * ramp(f, 1460, 48);
  if (compA > 0.005) {
    const bx0 = 1040;
    const maxW = 540;
    // Predicted bar (0.466×)
    ink(g, 'Predicted', bx0, 650, 21, compA * 0.85, P.gloss, 'left', 'gloss');
    gradBox(g, [bx0 + 132, 634, maxW * 0.466 * ramp(f, 1480, 48), 30], P.gold, P.orange, compA, {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.90,
      main: true,
    });
    mono(g, '0.466×', bx0 + 148 + maxW * 0.466, 650, 24, compA, P.gold, 'left', 700);

    // Measured bar (0.464× across 64 router layers)
    const mA = intro * measT;
    ink(g, '64 Layers', bx0, 706, 21, mA * 0.9, P.white, 'left', 'anchor', 700);
    gradBox(g, [bx0 + 132, 690, maxW * 0.464 * measT, 30], P.blue, P.green, mA, {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.90,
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
  const roll95 = ramp(f, 140, 340); // coral ball overshoots 3D ridge into -0.060 trap
  const weakT = ramp(f, 480, 60);
  const eq36W = ramp(f, 726, 46); // done at 772 << 1089
  const eq36A = intro * ramp(f, 726, 36);
  const barsIn = ramp(f, 1060, 56);
  const hi80 = ramp(f, 1140, 46);
  const roll80 = ramp(f, 1580, 260); // gold ball settles cleanly in -0.048 healthy valley
  const hi50 = ramp(f, 1996, 48);

  const leftDim = dimTo(1 - 0.44 * hi80 + 0.44 * ramp(f, 1560, 42) - 0.32 * hi50, 0.48);
  const rightDim = dimTo(barsIn, 0.28);

  // Centered hero Eq 36 floating cleanly on pure black.
  g.tex(`u_s = ${col(P.gold, '(1 - \\beta^2)')}\\,${col(P.cyan, 'g_s')} + ${col(P.purple, '\\beta^2')}\\,m_{s-1}`, 960, 112, 38, 'formula', {a: eq36A, write: eq36W});
  // Pixel-perfect gold Manim SurroundingRectangle spotlighting (1 - β²) when lookahead leverage is discussed.
  const boxA = intro * ramp(f, 940, 36) * (1 - 0.55 * hi50);
  if (boxA > 0.005) {
    surround(g, [822, 74, 148, 72], P.gold, boxA * 0.85, {st: 1.6});
  }
  ink(g, 'Nesterov Lookahead · 当步梯度杠杆', 960, 168, 21, eq36A * 0.72, P.gloss, 'center', 'gloss');

  // ── Left: Signature 3D Muon Double-Well Loss Landscape / Overshoot Basin (cinema3d.ts).
  const cam = makeCam3D({
    yaw: -0.54 + 0.035 * Math.sin(f / 260),
    pitch: 0.44,
    dist: 5.4,
    cx: 530,
    cy: 466,
    scale: 590,
  });

  // Double-well potential: healthy basin at u = -0.95 (-0.048), central ridge at u = 0, degraded trap at u = +1.05 (-0.060).
  const potZ = (u: number, v: number) =>
    0.58 * Math.exp(-Math.pow(u / 0.52, 2)) -
    0.42 * Math.exp(-Math.pow((u + 0.95) / 0.58, 2)) -
    0.52 * Math.exp(-Math.pow((u - 1.05) / 0.62, 2)) +
    0.26 * v * v;

  drawGrid3D(g, cam, {
    xRange: [-1.62, 1.62],
    yRange: [-1.14, 1.14],
    z: -0.82,
    stepX: 0.81,
    stepY: 0.57,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * valleyIn * leftDim * 0.22,
    borderAlpha: intro * valleyIn * leftDim * 0.44,
    st: 1.1,
    main: true,
  });
  drawSurface3D(g, cam, potZ, [-1.56, 1.56], [-1.02, 1.02], {
    nu: 22,
    nv: 13,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: intro * valleyIn * leftDim * 0.36,
    shadeStrength: 0.52,
    main: true,
  });

  // 3D Coral β = 0.95 trajectory overshooting over the central ridge into the degraded right basin.
  const badPts3: Vec3[] = Array.from({length: 48}, (_, k) => {
    const t = k / 47;
    const u = mix(-1.26, 1.06, t) + 0.08 * Math.sin(t * 7);
    const v = 0.32 * Math.sin(t * Math.PI * 1.35) * (1 - 0.5 * t);
    return [u, v, potZ(u, v) + 0.07];
  });
  const badProj: XY[] = badPts3.map(p => {
    const pr = cam.project(p);
    return [pr.x, pr.y];
  });
  const badShown = trace(badProj, roll95);
  if (badShown.length >= 2) {
    g.path(badShown, P.coral, 3.2, intro * valleyIn * leftDim * 0.92, true);
    const tip = badShown[badShown.length - 1];
    // Hero rolling ball #1: restrained focal accent glow (glow=6) + crisp white specular core.
    matteDot(g, tip[0], tip[1], 10.5, P.coral, intro * valleyIn * leftDim, {
      ring: P.white,
      ringSt: 1.5,
      glow: 6,
      core: true,
      main: true,
    });
  }

  // Weak restoring arrow inside degraded right basin (unable to climb ridge back).
  if (weakT > 0.005) {
    const pA = cam.project([1.05, 0.0, potZ(1.05, 0.0) + 0.14]);
    const pB = cam.project([0.74, -0.05, potZ(0.74, -0.05) + 0.24]);
    g.line([pA.x, pA.y, pB.x, pB.y], P.orange, 2.2, intro * weakT * leftDim * 0.85, true, false, true);
  }

  // 3D Gold β = 0.80 damped trajectory staying cleanly inside the healthy left valley.
  const goldIn = ramp(f, 1570, 26);
  if (roll80 > 0.005) {
    const goodPts3: Vec3[] = Array.from({length: 36}, (_, k) => {
      const t = k / 35;
      const u = mix(-1.38, -0.92, t) + 0.06 * Math.sin(t * 9) * (1 - t);
      const v = -0.34 * (1 - t);
      return [u, v, potZ(u, v) + 0.08];
    });
    const goodProj: XY[] = goodPts3.map(p => {
      const pr = cam.project(p);
      return [pr.x, pr.y];
    });
    const goodShown = trace(goodProj, roll80);
    if (goodShown.length >= 2) {
      g.path(goodShown, P.gold, 3.4, intro * goldIn, true);
      const tip = goodShown[goodShown.length - 1];
      // Hero rolling ball #2: restrained focal accent glow (glow=6) + crisp white specular core.
      matteDot(g, tip[0], tip[1], 10.5, P.gold, intro * goldIn, {
        ring: P.white,
        ringSt: 1.6,
        glow: 6,
        core: true,
        main: true,
      });
    }
  }

  // Clean 3D landscape callouts strictly OUTSIDE grid/surface lines (zero line hits!).
  g.tex(col(P.gold, '\\beta=0.80'), 296, 250, 22, 'formula', {a: intro * goldIn});
  ink(g, 'Overshoot Ridge', 530, 224, 20, intro * valleyIn * leftDim * 0.72, P.gloss, 'center', 'gloss');
  g.tex(col(P.coral, '\\beta=0.95'), 764, 250, 22, 'formula', {a: intro * valleyIn * leftDim});

  // Basin labels floating cleanly BELOW the 3D grid (y = 724 & 756).
  mono(g, '-0.048', 352, 724, 24, intro * valleyIn * leftDim, P.green, 'center', 700);
  ink(g, 'Healthy Basin', 352, 756, 20, intro * valleyIn * leftDim * 0.80, P.green, 'center', 'gloss');
  mono(g, '-0.060', 718, 724, 24, intro * valleyIn * leftDim, P.coral, 'center', 700);
  ink(g, 'OOD Trap', 718, 756, 20, intro * valleyIn * leftDim * 0.80, P.coral, 'center', 'gloss');

  // ── Right: Luminous smooth adjacent-hue gradient bars (1 - β² fresh weight & variance energy).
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
      color2: P.orange,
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
      color2: P.orange,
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
      color2: P.magenta,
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

    // Two sleek stacked jewel-gradient bars: top = linear weight, bottom = variance energy (strictly glow=0).
    const bx = rx;
    const by1 = row.y + 30;
    const by2 = row.y + 56;
    // Background quiet track hairline stops cleanly at bx + barW (readout column sits to the RIGHT at bx + barW + 18).
    g.line([bx, by1 + 10, bx + barW, by1 + 10], P.axis, 1, a * 0.30);
    g.line([bx, by2 + 10, bx + barW, by2 + 10], P.axis, 1, a * 0.30);

    gradBox(g, [bx, by1, barW * row.wt, 20], P.blue, P.lightCyan, a, {dir: 'x', line: P.white, st: 1.15, fillAlpha: 0.90, main: true});
    mono(g, row.wtTxt, bx + barW + 18, by1 + 10, 20, a, P.cyan, 'left', 700);

    gradBox(g, [bx, by2, barW * row.va, 20], row.color, row.color2, a, {dir: 'x', line: P.white, st: 1.15, fillAlpha: 0.90, main: true});
    mono(g, row.vaTxt, bx + barW + 18, by2 + 10, 20, a, row.color, 'left', 700);
  }
}
