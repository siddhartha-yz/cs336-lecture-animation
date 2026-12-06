// Act 3.4–3.6 · Fig 18 Muon β=0.95 question, Eq 35 gradient decomposition + 3D NS chamber, Eq 36 Nesterov & async overshoot.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, card, check, clamp, col, dial, header, ink, lin, mix, plotCurve,
  ramp, trace, type XY,
} from './kit';

// ── 3.4 muon_095_overshoot_question (2165f + 180f hold, stableFrames: [1012, 1840]) ──
export function muonOvershootQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  // Subtle breathing stays safely inside y <= 764 so (960, 831..843) countdown arc is 100% unobstructed.
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 420]);

  header(
    g,
    'The Muon Momentum Paradox · Figure 18',
    '离线 SFT 稳健的 β = 0.95，为何在在线 MOPD 中开局崩塌？',
    'p. 41 · FIG 18',
    P.coral,
    intro,
  );

  // Left Inset: Offline SFT (x=112..672, y=156..668)
  const sftT = ramp(f, 402, 40);
  const sftCurveT = ramp(f, 520, 180);
  const sftOkT = ramp(f, 760, 34);

  card(g, [112, 156, 560, 512], P.cyan, Math.max(intro * 0.45, sftT), {
    accent2: P.green,
    glassAlpha: mix(0.14, 0.24, sftT),
    glow: 8 * sftT,
  });
  ink(g, 'Offline SFT · 离线监督微调', 140, 198, 25, Math.max(intro * 0.65, sftT), P.cyan, 'left', 'anchor', 700);
  const sftBetaW = ramp(f, 620, 44); // finishes 664, well before 1012
  if (sftBetaW > 0.002) {
    g.tex(`\\text{Muon}\\;${col(P.cyan, '\\beta = 0.95')}`, 644, 198, 25, 'formula', {a: Math.max(intro * 0.5, sftT), write: sftBetaW, align: 'right', glow: sftBetaW >= 0.99 ? 6 : 0});
  }

  // SFT Plot axes (x=176..636, y=248..548)
  const sBox: [number, number, number, number] = [176, 248, 460, 300];
  const sA = Math.max(intro * 0.5, sftT);
  g.line([sBox[0], sBox[1], sBox[0], sBox[1] + sBox[3]], P.axis, 2, sA, false, true);
  g.line([sBox[0], sBox[1] + sBox[3], sBox[0] + sBox[2], sBox[1] + sBox[3]], P.axis, 2, sA, false, true);
  for (let i = 1; i <= 3; i++) {
    const gy = sBox[1] + (sBox[3] * i) / 4;
    g.line([sBox[0], gy, sBox[0] + sBox[2], gy], P.axis, 1, 0.35 * sA, false, false, true);
  }
  ink(g, 'Loss', 164, 258, 20, 0.85 * sA, P.gloss, 'right');
  ink(g, 'Training Steps', 406, 578, 20, 0.85 * sA, P.gloss);

  // Smooth monotonically converging SFT curve
  const sftPts = plotCurve(sBox, u => 0.16 + 0.72 * Math.exp(-3.4 * u) + 0.03 * Math.cos(u * 6) * Math.exp(-2 * u), 56);
  const sftShown = trace(sftPts, sftCurveT);
  if (sftShown.length >= 2) {
    g.path(sftShown, P.cyan, 4, sftT, true, false, 10 * sftT);
    const tip = sftShown[sftShown.length - 1];
    g.dot(tip[0], tip[1], 7, P.green, sftT, false, 10 * sftT);
    g.dot(tip[0], tip[1], 3, P.white, sftT);
  }
  if (sftOkT > 0.005) {
    check(g, 198, 628, 22, P.green, sftOkT);
    ink(g, 'Smooth & Reliable · 稳健平滑收敛', 226, 628, 22, sftOkT, P.green, 'left', 'anchor', 700);
  }

  // Right Main Plot: Figure 18 On-Policy MOPD (x=706..1808, y=156..668)
  const mopdT = ramp(f, 948, 42);
  const dropT = ramp(f, 1296, 280);
  const trapT = ramp(f, 1536, 40);
  const qT = ramp(f, 1786, 40);

  card(g, [706, 156, 1102, 512], P.coral, Math.max(intro * 0.45, mopdT), {
    accent2: P.orange,
    glassAlpha: mix(0.12, 0.24, mopdT),
    glow: 10 * mopdT,
  });
  ink(g, 'On-Policy MOPD · Figure 18 Trajectory', 736, 198, 25, Math.max(intro * 0.65, mopdT), P.coral, 'left', 'anchor', 700);
  const mopdBetaW = ramp(f, 1024, 44); // starts AFTER 1012, finishes 1068 (well before 1840!)
  if (mopdT > 0.002 && mopdBetaW > 0.002) {
    g.tex(`\\text{Same}\\;${col(P.coral, '\\beta = 0.95')}`, 1780, 198, 25, 'formula', {a: mopdT, write: mopdBetaW, align: 'right', glow: mopdBetaW >= 0.99 ? 8 : 0});
  }

  // Fig 18 Axes (x=832..1762, y=248..548)
  const mBox: [number, number, number, number] = [832, 248, 930, 300];
  const mA = Math.max(intro * 0.5, mopdT);
  g.line([mBox[0], mBox[1], mBox[0], mBox[1] + mBox[3]], P.axis, 2, mA, false, true);
  g.line([mBox[0], mBox[1] + mBox[3], mBox[0] + mBox[2], mBox[1] + mBox[3]], P.axis, 2, mA, false, true);

  // Y ticks from -0.044 (top, v=1) to -0.064 (bottom, v=0)
  const yValToV = (val: number) => clamp((val - -0.064) / (-0.044 - -0.064));
  for (const val of [-0.045, -0.050, -0.055, -0.060]) {
    const v = yValToV(val);
    const py = mBox[1] + (1 - v) * mBox[3];
    g.line([mBox[0], py, mBox[0] + mBox[2], py], P.axis, 1.1, 0.4 * mA, false, false, true);
    ink(g, val.toFixed(3), mBox[0] - 16, py, 20, 0.88 * mA, val === -0.06 ? P.coral : P.gloss, 'right', 'number', val === -0.06 ? 700 : 400);
  }
  ink(g, 'Log-Prob Gap', 832, 228, 20, 0.82 * mA, P.gloss, 'left');
  ink(g, 'MOPD Training Steps · 训练步数', 1297, 578, 20, 0.85 * mA, P.gloss);

  // Subtle healthy reference band near -0.048
  const y048 = mBox[1] + (1 - yValToV(-0.048)) * mBox[3];
  g.line([mBox[0], y048, mBox[0] + mBox[2], y048], P.green, 1.8, 0.52 * mopdT, false, false, true);
  ink(g, 'Healthy Distillation Region', 1756, y048 - 18, 20, 0.68 * mopdT, P.green, 'right');

  // Trapped -0.060 horizontal glow band
  const y060 = mBox[1] + (1 - yValToV(-0.060)) * mBox[3];
  if (trapT > 0.005) {
    g.gradRect([mBox[0] + 180, y060 - 16, mBox[2] - 180, 32], P.coral, P.orange, {
      a: 0.22 * trapT,
      line: P.coral,
      st: 0,
      main: false,
    });
    g.line([mBox[0], y060, mBox[0] + mBox[2], y060], P.coral, 2, 0.72 * trapT, false, false, true, 6 * trapT);
  }

  // Dramatic β=0.95 early plunge & flatline at -0.060
  const plungePts = plotCurve(
    mBox,
    u => {
      // Starts around -0.0525, plunges rapidly by u=0.18 to -0.0612, settles permanently at -0.060
      const val =
        -0.060 +
        0.0078 * Math.exp(-16 * u) -
        0.0014 * Math.exp(-Math.pow((u - 0.16) / 0.07, 2)) +
        0.00035 * Math.sin(u * 26) * Math.exp(-1.5 * u);
      return yValToV(val);
    },
    80,
  );
  const plungeShown = trace(plungePts, dropT);
  if (plungeShown.length >= 2) {
    g.path(plungeShown, P.coral, 4.5, mopdT, true, false, 12 * mopdT);
    const tip = plungeShown[plungeShown.length - 1];
    g.dot(tip[0], tip[1], 8, P.coral, mopdT, false, 12 * mopdT);
    g.dot(tip[0], tip[1], 3.2, P.white, mopdT);
  }

  // Trapped plateau callout cleanly placed BELOW curve? No, y060 is near bottom (y=488), place cleanly above tail at y=424!
  if (trapT > 0.005) {
    card(g, [1206, 366, 488, 92], P.coral, trapT, {glassAlpha: 0.30, glow: 10, strip: false});
    ink(g, 'Trapped Plateau: -0.060', 1450, 398, 25, trapT, P.coral, 'center', 'number', 700);
    ink(g, '开局陡降并持续卡死于低位平台', 1450, 434, 21, 0.92 * trapT, P.white);
  }

  // Pulsing golden Question beacon hovering cleanly in upper-right plot space (far from text)
  if (qT > 0.005) {
    const pulse = 0.85 + 0.15 * Math.sin(f / 14);
    const qx = 1728;
    const qy = 330;
    g.dot(qx, qy, 34, P.gold, 0.20 * qT * pulse, false, 18 * qT);
    g.path(
      Array.from({length: 41}, (_, i) => {
        const ang = (i / 40) * 2 * Math.PI;
        return [qx + 32 * Math.cos(ang), qy + 32 * Math.sin(ang)] as XY;
      }),
      P.gold,
      2.6,
      qT,
      false,
      false,
      10 * qT,
    );
    ink(g, '?', qx, qy + 2, 42, qT, P.gold, 'center', 'question', 700);
  }

  // Question prompt banner strictly at y=694..762 (leaves y=766..890 completely clear for (960, 831) countdown arc!)
  if (qT > 0.005) {
    card(g, [196, 694, 1528, 68], P.gold, qT, {accent2: P.orange, glassAlpha: 0.26, glow: 12, strip: false});
    ink(
      g,
      'Why does high momentum (β = 0.95) sabotage an orthogonalized on-policy optimizer? · 为何高动量反噬正交优化器？',
      960,
      728,
      24,
      qT,
      P.gold,
      'center',
      'question',
      700,
    );
  }
}

// ── 3.5 gradient_decomp_bias_amp_eq35_reveal (2411f, stableFrames: [1138, 2049]) ──
export function gradientDecompBiasAmp(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Gradient Decomposition & Newton–Schulz Bias Amplification',
    'Eq 35 三分分解：高动量过度平滑噪声，反将微弱系统偏置放大至 ~1',
    'pp. 41–42 · EQ 35',
    P.gold,
    intro,
  );

  // Top Hero Eq 35 Card (x=112..1808, y=150..280)
  const eqW = ramp(f, 24, 48); // completes at f=72, well before 1138!
  const sigT = ramp(f, 220, 32);
  const biasT = ramp(f, 260, 32);
  const noiseT = ramp(f, 336, 32);

  card(g, [112, 150, 1696, 130], P.gold, intro, {accent2: P.cyan, glassAlpha: 0.22, glow: 10});
  ink(g, 'Eq (35)', 142, 198, 24, intro, P.gold, 'left', 'number', 700);
  if (intro > 0.002 && eqW > 0.002) {
    g.tex(`g_s = ${col(P.cyan, '\\mu_s^{\\mathrm{signal}}')} + ${col(P.coral, '\\mu_s^{\\mathrm{bias}}')} + ${col(P.gloss, '\\xi_s')}`, 960, 198, 36, 'formula', {a: intro, write: eqW, glow: eqW >= 0.99 ? 8 : 0});
  }
  // Three aligned color-coded subtitles beneath Eq 35
  ink(g, 'Signal · 有效任务信号', 540, 254, 21, Math.max(intro * 0.45, sigT), P.cyan, 'center', 'anchor', 700);
  ink(g, 'Systematic Bias · 微弱系统偏置', 960, 254, 21, Math.max(intro * 0.45, biasT), P.coral, 'center', 'anchor', 700);
  ink(g, 'Isotropic Noise · 各向同性噪声', 1380, 254, 21, Math.max(intro * 0.45, noiseT), P.gloss, 'center', 'anchor', 700);

  // Left-Center 3D Vector & Singular-Value Chamber (x=112..1188, y=302..844)
  const nsT = ramp(f, 486, 48);
  const smoothT = ramp(f, 780, 90);
  const ampT = ramp(f, 1062, 76);
  const driftT = ramp(f, 1344, 80);

  card(g, [112, 302, 1076, 542], P.cyan, intro, {accent2: P.coral, glassAlpha: 0.14, glow: 6});
  ink(g, 'Newton–Schulz Singular-Value Chamber · 奇异值归一空间', 142, 338, 23, intro, P.lightCyan, 'left', 'anchor', 700);
  const sigW = ramp(f, 582, 44); // finishes 626, well before 1138
  if (nsT > 0.002 && sigW > 0.002) {
    g.tex(`\\sigma_i \\to ${col(P.gold, '1')}`, 1158, 338, 25, 'formula', {a: nsT, write: sigW, align: 'right', glow: sigW >= 0.99 ? 8 : 0});
  }

  const cam = makeCam3D({
    yaw: -0.62 + 0.08 * Math.sin(f / 220),
    pitch: 0.34,
    dist: 5.2,
    cx: 650,
    cy: 572,
    scale: 520,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -1.1,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * intro,
    borderAlpha: 0.45 * intro,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.25, 1.25],
    yRange: [-1.25, 1.25],
    zRange: [-1.05, 1.15],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: 0.65 * intro,
    st: 1.6,
    main: false,
  });

  // Unit Singular-Value Shell (σ ≈ 1) rendered as translucent 3D latitude/longitude shell + glowing equatorial ring
  if (nsT > 0.005) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)] as Vec3,
      [0, 2 * Math.PI],
      [-Math.PI * 0.42, Math.PI * 0.42],
      {
        nu: 20,
        nv: 10,
        color: P.blue,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: 0.16 * nsT,
        shadeStrength: 0.5,
        main: true,
      },
    );
    const eqRing: Vec3[] = Array.from({length: 49}, (_, k) => {
      const a = (k / 48) * 2 * Math.PI;
      return [Math.cos(a), Math.sin(a), 0];
    });
    drawCurve3D(g, cam, eqRing, P.gold, {st: 2.0, a: 0.68 * nsT, dashed: true, glow: 6 * nsT});
  }

  const origin2 = cam.project([0, 0, 0]);

  // Isotropic noise cloud ξ_s: shrinks sharply under β=0.95 heavy EMA smoothing
  const noiseRad = mix(0.88, 0.24, smoothT);
  for (let i = 0; i < 14; i++) {
    const phi = (i / 14) * 2 * Math.PI + f * 0.003;
    const elev = Math.sin(i * 2.3) * 0.65;
    const tip = cam.project([
      noiseRad * Math.cos(elev) * Math.cos(phi),
      noiseRad * Math.cos(elev) * Math.sin(phi),
      noiseRad * Math.sin(elev),
    ]);
    g.line([origin2.x, origin2.y, tip.x, tip.y], P.gloss, 1.5, mix(0.65, 0.26, smoothT) * noiseT, false);
    g.dot(tip.x, tip.y, 3.8, P.gloss, mix(0.8, 0.35, smoothT) * noiseT);
  }

  // Signal vector μ_s^signal (cyan along +X/+Z)
  if (sigT > 0.005) {
    const sigTip = cam.project([0.82, -0.25, 0.52]);
    g.line([origin2.x, origin2.y, sigTip.x, sigTip.y], P.cyan, 3.6, sigT, true, true, false, 10 * sigT);
    g.dot(sigTip.x, sigTip.y, 6, P.cyan, sigT, false, 10 * sigT);
  }

  // Systematic bias vector μ_s^bias (coral along neutral +Y direction): starts weak (0.28), amplified by NS to 1.04!
  if (biasT > 0.005) {
    const biasLen = mix(0.30, 1.04, ampT);
    const biasTip = cam.project([-0.18 * biasLen, 0.94 * biasLen, 0.28 * biasLen]);
    g.line(
      [origin2.x, origin2.y, biasTip.x, biasTip.y],
      P.coral,
      mix(2.6, 5.2, ampT),
      biasT,
      true,
      true,
      false,
      mix(4, 18, ampT),
    );
    g.dot(biasTip.x, biasTip.y, mix(5, 9, ampT), P.coral, biasT, false, 14 * ampT);
    g.dot(biasTip.x, biasTip.y, 3.5, P.white, ampT);
  }

  // Correlated random-walk drift ribbon spiraling outward along neutral plane
  if (driftT > 0.005) {
    const driftPts: Vec3[] = Array.from({length: 36}, (_, k) => {
      const u = (k / 35) * driftT;
      return [
        -0.18 + 0.16 * Math.sin(u * 9),
        0.35 + 1.02 * u,
        0.15 + 0.24 * Math.cos(u * 7) * u,
      ];
    });
    drawCurve3D(g, cam, driftPts, P.orange, {st: 3.0, a: 0.9 * driftT, glow: 10 * driftT});
  }

  // Clean bottom annotation strip inside 3D Chamber (well clear of 3D geometry)
  ink(
    g,
    'β = 0.95 over-suppresses ξ → weak bias gets normalized to ~1 & drifts',
    142,
    788,
    21,
    ampT,
    P.coral,
    'left',
    'anchor',
    700,
  );
  ink(
    g,
    '过度平滑噪声后，微弱系统偏置被 Newton–Schulz 归一放大并引发相关随机游走漂移',
    142,
    820,
    20,
    0.88 * ampT,
    P.gloss,
    'left',
  );

  // Right Column: 0.466× Predicted vs 0.464× Measured Across All 64 Router Layers (x=1216..1808, y=302..844)
  const predT = ramp(f, 1506, 40);
  const predDialT = ramp(f, 1704, 60);
  const measDialT = ramp(f, 2028, 60);
  const matchT = ramp(f, 2190, 40);

  card(g, [1216, 302, 592, 542], P.gold, Math.max(intro * 0.35, predT), {
    accent2: P.green,
    glassAlpha: mix(0.12, 0.24, predT),
    glow: 10 * measDialT,
  });
  ink(g, '100-Step Pure-Noise Displacement', 1512, 342, 24, Math.max(intro * 0.5, predT), P.white, 'center', 'anchor', 700);
  const predBetaW = ramp(f, 1536, 46); // finishes 1582, well before 2049!
  if (predT > 0.002 && predBetaW > 0.002) {
    g.tex(`${col(P.coral, '\\beta = 0.95')} \\;\\longrightarrow\\; ${col(P.gold, '\\beta = 0.80')}`, 1512, 384, 26, 'formula', {a: predT, write: predBetaW, glow: predBetaW >= 0.99 ? 6 : 0});
  }

  // Left Dial: Predicted 0.466×
  const lx = 1368;
  const rx = 1656;
  const dy = 516;
  dial(g, lx, dy, 70, 0.466 * predDialT, P.cyan, Math.max(predT * 0.5, predDialT), predDialT, {sweep: 1.0});
  ink(g, '0.466×', lx, dy, 30, predDialT, P.cyan, 'center', 'number', 700);
  ink(g, 'Theory Predicted', lx, 628, 21, predDialT, P.white, 'center', 'anchor', 700);
  ink(g, '理论预测位移缩放', lx, 658, 20, 0.86 * predDialT, P.gloss);

  // Right Dial: Measured 0.464× across 64 Router Layers
  dial(g, rx, dy, 70, 0.464 * measDialT, P.gold, Math.max(predT * 0.4, measDialT), measDialT, {sweep: 1.0});
  ink(g, '0.464×', rx, dy, 30, measDialT, P.gold, 'center', 'number', 700);
  ink(g, 'Measured (64 Layers)', rx, 628, 21, measDialT, P.white, 'center', 'anchor', 700);
  ink(g, '全模型 64 路由层实测', rx, 658, 20, 0.86 * measDialT, P.gloss);

  // Bottom verification verdict box inside right column
  if (matchT > 0.005) {
    card(g, [1248, 700, 528, 114], P.green, matchT, {accent2: P.gold, glassAlpha: 0.28, glow: 12, strip: false});
    ink(g, '0.466×  ≈  0.464×   (Δ = 0.002×)', 1512, 740, 26, matchT, P.green, 'center', 'number', 700);
    ink(g, 'Matches all 64 router layers to the 3rd decimal place', 1512, 782, 20, 0.92 * matchT, P.white);
  }
}

// ── 3.6 async_overshoot_and_nesterov_eq36 (2486f, stableFrames: [1156, 2113]) ─
export function asyncOvershootAndNesterov(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Async-Rollout Overshoot & Nesterov Lookahead · Eq 36',
    '异步采样不可逆过冲与 Nesterov 前瞻杠杆：β = 0.80 稳升至 -0.048',
    'p. 42 · EQ 36',
    P.gold,
    intro,
  );

  // Left Half: 3D Double-Well Potential Landscape (x=112..938, y=154..844)
  const overT = ramp(f, 110, 220);
  const weakT = ramp(f, 520, 60);
  const recoverT = ramp(f, 1740, 140);

  card(g, [112, 154, 826, 690], P.coral, intro, {accent2: P.gold, glassAlpha: 0.14, glow: 6});
  ink(g, 'Async-Rollout Irreversible Overshoot · 异步过冲陷阱', 142, 192, 23, intro, P.coral, 'left', 'anchor', 700);

  const cam = makeCam3D({
    yaw: -0.58 + 0.04 * Math.sin(f / 260),
    pitch: 0.44,
    dist: 5.5,
    cx: 525,
    cy: 516,
    scale: 520,
  });

  // Double-well potential: healthy basin at u = -0.95, ridge at u = 0, degraded trap basin at u = +1.05
  const potZ = (u: number, v: number) =>
    0.58 * Math.exp(-Math.pow(u / 0.52, 2)) -
    0.42 * Math.exp(-Math.pow((u + 0.95) / 0.58, 2)) -
    0.52 * Math.exp(-Math.pow((u - 1.05) / 0.62, 2)) +
    0.26 * v * v;

  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.2, 1.2],
    z: -0.68,
    stepX: 0.85,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.2 * intro,
    borderAlpha: 0.42 * intro,
  });
  drawSurface3D(g, cam, potZ, [-1.6, 1.6], [-1.05, 1.05], {
    nu: 24,
    nv: 14,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: 0.34 * intro,
    shadeStrength: 0.52,
    main: true,
  });

  // Coral β=0.95 trajectory overshooting over the ridge into the degraded right basin
  const badPts3: Vec3[] = Array.from({length: 48}, (_, k) => {
    const t = k / 47;
    const u = mix(-1.25, 1.08, t) + 0.08 * Math.sin(t * 7);
    const v = 0.34 * Math.sin(t * Math.PI * 1.35) * (1 - 0.5 * t);
    return [u, v, potZ(u, v) + 0.07];
  });
  const badProj: XY[] = badPts3.map(p => {
    const pr = cam.project(p);
    return [pr.x, pr.y];
  });
  const badShown = trace(badProj, overT);
  if (badShown.length >= 2) {
    g.path(badShown, P.coral, 4.2, intro, true, false, 12 * intro);
    const tip = badShown[badShown.length - 1];
    g.dot(tip[0], tip[1], 9, P.coral, intro, false, 14 * intro);
    g.dot(tip[0], tip[1], 3.5, P.white, intro);
  }

  // Weak restoring arrows inside the degraded basin (unable to climb ridge)
  if (weakT > 0.005) {
    const pA = cam.project([1.05, 0.0, potZ(1.05, 0.0) + 0.14]);
    const pB = cam.project([0.74, -0.05, potZ(0.74, -0.05) + 0.24]);
    g.line([pA.x, pA.y, pB.x, pB.y], P.orange, 2.6, weakT, true, false, true, 6 * weakT);
    ink(g, 'Degraded Basin (-0.060)', 720, 688, 21, weakT, P.coral, 'center', 'anchor', 700);
    ink(g, '专家仅对新访低质状态打分 · 缺乏回拉', 720, 720, 20, 0.88 * weakT, P.gloss);
  }

  // Gold β=0.80 damped trajectory staying cleanly inside the healthy left valley
  if (recoverT > 0.005) {
    const goodPts3: Vec3[] = Array.from({length: 36}, (_, k) => {
      const t = k / 35;
      const u = mix(-1.38, -0.92, t) + 0.06 * Math.sin(t * 9) * (1 - t);
      const v = -0.35 * (1 - t);
      return [u, v, potZ(u, v) + 0.08];
    });
    const goodProj: XY[] = goodPts3.map(p => {
      const pr = cam.project(p);
      return [pr.x, pr.y];
    });
    const goodShown = trace(goodProj, recoverT);
    if (goodShown.length >= 2) {
      g.path(goodShown, P.gold, 4.4, recoverT, true, false, 12 * recoverT);
      const tip = goodShown[goodShown.length - 1];
      g.dot(tip[0], tip[1], 9, P.gold, recoverT, false, 14 * recoverT);
      g.dot(tip[0], tip[1], 3.5, P.white, recoverT);
    }
    ink(g, 'Healthy Valley (-0.048)', 318, 688, 21, recoverT, P.gold, 'center', 'anchor', 700);
    ink(g, 'β = 0.80 稳居优质采样区', 318, 720, 20, 0.9 * recoverT, P.green);
  }

  ink(g, 'Healthy Policy Basin', 292, 286, 21, 0.85 * intro, P.cyan, 'center', 'anchor', 700);
  ink(g, 'Overshoot Ridge', 536, 256, 20, 0.78 * intro, P.gloss);
  ink(g, 'β = 0.95 Inertia', 748, 286, 21, 0.88 * overT, P.coral, 'center', 'anchor', 700);

  // Bottom summary bar inside Left Panel
  ink(g, 'Stale async inertia pushes past the ridge; on-policy scoring locks the trap', 525, 796, 20, 0.86 * weakT, P.gloss);

  // Right Half: Eq 36 + 3 Beta Dials + Fig 18 Plateau Recovery (x=968..1808, y=154..844)
  const eq36A = ramp(f, 816, 30);
  const eq36W = ramp(f, 834, 48); // finishes 882, well before 1156!

  // Top Eq 36 Card (y=154..322)
  card(g, [968, 154, 840, 168], P.gold, Math.max(intro * 0.35, eq36A), {
    accent2: P.cyan,
    glassAlpha: mix(0.12, 0.26, eq36A),
    glow: 10 * eq36A,
  });
  ink(g, 'Eq (36) · Nesterov Lookahead Leverage · 前瞻动量杠杆', 996, 190, 22, Math.max(intro * 0.55, eq36A), P.gold, 'left', 'anchor', 700);
  if (eq36A > 0.002 && eq36W > 0.002) {
    g.tex(`u_s = ${col(P.gold, '(1 - \\beta^2)')}\\,${col(P.cyan, 'g_s')} + ${col(P.purple, '\\beta^2')}\\,m_{s-1}`, 1388, 248, 31, 'formula', {a: eq36A, write: eq36W, glow: eq36W >= 0.99 ? 8 : 0});
  }
  ink(g, 'Fresh gradient g gets linear weight (1 − β²) · 当步梯度杠杆放大', 1388, 298, 20, 0.88 * eq36A, P.gloss);

  // Middle Row: 3 Beta Comparison Dial Cards (y=346..610, width=266 each, gap=21)
  const b95T = ramp(f, 1116, 34);
  const b80T = ramp(f, 1254, 44);
  const b50T = ramp(f, 2118, 44);

  const specs: readonly [number, string, string, string, string, number, string, number][] = [
    [b95T, 'β = 0.95', '9.8% Wt', '23% Var', '-0.060 Trap', 0.23, P.coral, 0],
    [b80T, 'β = 0.80 ★', '36% Wt', '74% Var', '-0.048 Lift', 0.74, P.gold, 1],
    [b50T, 'β = 0.50', '75% Wt', '96.4% Var', '-0.048 Same', 0.964, P.cyan, 0],
  ];
  specs.forEach(([a, title, wt, vr, plat, val, c, isHero], i) => {
    const x = 968 + i * 287;
    const baseA = Math.max(eq36A * 0.30, a);
    card(g, [x, 346, 266, 264], c, baseA, {
      glassAlpha: mix(0.10, isHero ? 0.30 : 0.22, a),
      glow: (isHero ? 14 : 8) * a,
    });
    const cx = x + 133;
    const cy = 438;
    dial(g, cx, cy, 44, val * a, c, baseA, a, {sweep: 1.0});
    ink(g, vr.split(' ')[0], cx, cy, 22, a, P.white, 'center', 'number', 700);
    // Clean text well below dial ticks (438 + 44 + 16 = 498 -> text at 522, 554, 586)
    ink(g, title, cx, 524, 22, baseA, c, 'center', 'anchor', 700);
    ink(g, `${wt} · ${vr}`, cx, 556, 20, 0.92 * a, P.white, 'center', 'number');
    ink(g, plat, cx, 588, 20, 0.9 * a, isHero ? P.green : P.gloss, 'center', 'number', isHero ? 700 : 400);
  });

  // Bottom Right: Fig 18 Plateau Recovery Comparison Plot (x=968..1808, y=634..844)
  const liftT = ramp(f, 1740, 120);
  const b50CurveT = ramp(f, 2142, 80);

  card(g, [968, 634, 840, 210], P.green, Math.max(eq36A * 0.35, liftT), {
    accent2: P.gold,
    glassAlpha: 0.16,
    glow: 8 * liftT,
  });
  ink(g, 'Fig 18 Plateau Lift · 平台由 -0.060 稳升至 -0.048', 996, 666, 21, Math.max(eq36A * 0.5, liftT), P.white, 'left', 'anchor', 700);

  const pBox: [number, number, number, number] = [1062, 692, 578, 124];
  const pA = Math.max(eq36A * 0.45, liftT);
  g.line([pBox[0], pBox[1], pBox[0], pBox[1] + pBox[3]], P.axis, 1.8, pA);
  g.line([pBox[0], pBox[1] + pBox[3], pBox[0] + pBox[2], pBox[1] + pBox[3]], P.axis, 1.8, pA);

  const toV = (val: number) => clamp((val - -0.064) / (-0.044 - -0.064));
  for (const val of [-0.048, -0.060]) {
    const py = pBox[1] + (1 - toV(val)) * pBox[3];
    g.line([pBox[0], py, pBox[0] + pBox[2], py], val === -0.048 ? P.gold : P.coral, 1.2, 0.48 * pA, false, false, true);
    ink(g, val.toFixed(3), pBox[0] - 12, py, 20, 0.9 * pA, val === -0.048 ? P.gold : P.coral, 'right', 'number', 700);
  }

  // β = 0.95 stuck at -0.060
  const c95 = plotCurve(pBox, u => toV(-0.060 + 0.0075 * Math.exp(-15 * u) - 0.0012 * Math.exp(-Math.pow((u - 0.16) / 0.07, 2))), 60);
  g.path(c95, P.coral, 3.0, pA, true);
  ink(g, 'β=0.95', 1656, pBox[1] + (1 - toV(-0.060)) * pBox[3], 20, pA, P.coral, 'left', 'number', 700);

  // β = 0.80 rising to -0.048
  const c80 = plotCurve(pBox, u => toV(-0.048 - 0.0055 * Math.exp(-7 * u) + 0.0005 * Math.sin(u * 18) * Math.exp(-2 * u)), 60);
  const c80Shown = trace(c80, liftT);
  if (c80Shown.length >= 2) {
    g.path(c80Shown, P.gold, 4.0, liftT, true, false, 12 * liftT);
    ink(g, 'β=0.80', 1656, pBox[1] + (1 - toV(-0.048)) * pBox[3] - 12, 21, liftT, P.gold, 'left', 'number', 700);
  }

  // β = 0.50 overlapping -0.048 dashed
  const c50 = plotCurve(pBox, u => toV(-0.0484 - 0.005 * Math.exp(-8 * u)), 60);
  const c50Shown = trace(c50, b50CurveT);
  if (c50Shown.length >= 2) {
    g.path(c50Shown, P.cyan, 2.6, b50CurveT, true, true);
    ink(g, 'β=0.50', 1656, pBox[1] + (1 - toV(-0.048)) * pBox[3] + 18, 20, b50CurveT, P.cyan, 'left', 'number');
  }
}
