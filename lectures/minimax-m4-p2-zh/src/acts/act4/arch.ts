// Forge Post-Training Infra (Part 1) · Scenes 1–3:
// 1. three_rl_infra_challenges (subtle 3D architectural floor + jewel motifs)
// 2. forge_overall_architecture_fig20 (3D perspective Colocated Accelerator Pool + jewel subsystems)
// 3. rl_and_opd_iteration_timeline_fig21 (luminous smooth adjacent-hue Gantt ribbons)
// Refined 3Blue1Brown Cinema aesthetic on #000000: luminous gradients, zero glass walls, zero rect/text glow.
import {drawGrid3D, drawSurfaces3D, makeCam3D} from '../../cinema3d';
import {
  JEWEL,
  P,
  axesGrid,
  blendJewelBox,
  braceH,
  cite,
  clamp,
  col,
  cycle,
  fall,
  heroDot,
  ink,
  jewelBox,
  lin,
  matteDot,
  mix,
  ortho,
  pieGauge,
  pulse,
  ramp,
  spot,
  surround,
  tex,
  trace,
  type Draw,
  type XY,
} from './kit';

// ── Scene 1 · three_rl_infra_challenges (2542f, stable=[1176, 2160]) ────────
export const threeChallenges: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Gentle breathing camera — ultra-calm, authentic 3B1B Cinema feel.
  g.camera(1 + 0.008 * Math.sin(f / 320), 0, 0, [960, 440]);

  // Subtle 3D architectural floor plane strictly below pillar labels (y=758..845, zero text crossing).
  const floorCam = makeCam3D({
    yaw: mix(-0.14, 0.14, lin(f, 0, b.row.frames)),
    pitch: 0.36,
    dist: 8.6,
    cx: 960,
    cy: 798,
    scale: 940,
    target: [0, 0, 0],
  });
  drawGrid3D(g, floorCam, {
    xRange: [-4.2, 4.2],
    yRange: [-0.62, 0.62],
    stepX: 0.84,
    stepY: 0.31,
    color: P.blue,
    borderColor: P.lightCyan,
    a: 0.15 * env,
    borderAlpha: 0.28 * env,
    main: false,
  });

  // Spotlight envelopes locked to freshly aligned Cloud STT beats:
  // First@528 stability@552, Second@1170 efficiency@1200, Third@1884 flexibility@1914.
  const introEnd = ramp(f, 495, 36);
  const s1Active = ramp(f, 515, 36) * fall(f, 1140, 36);
  const s2Active = ramp(f, 1155, 36) * fall(f, 1855, 36);
  const s3Active = ramp(f, 1870, 36);

  const a1 = env * mix(0.84, spot(s1Active, 0.24), introEnd);
  const a2 = env * mix(0.84, spot(s2Active, 0.24), introEnd);
  const a3 = env * mix(0.84, spot(s3Active, 0.24), introEnd);

  // Centered floating concept anchor (pure 3B1B typography, zero middots).
  ink(g, '2.74T Agentic RL', 960, 88, 36, env * 0.94, P.white, 'center', 'anchor', 700);
  ink(g, 'Three Unforgiving Systems Mandates', 960, 128, 21, env * 0.62, P.gloss);

  // Subtle gliding 1.5px gold SurroundingRectangle highlighting each pillar in turn.
  surround(g, [145, 202, 450, 558], P.gold, env * s1Active * 0.62, 1.5, false);
  surround(g, [718, 202, 484, 558], P.gold, env * s2Active * 0.62, 1.5, false);
  surround(g, [1324, 202, 462, 558], P.gold, env * s3Active * 0.62, 1.5, false);

  // ── MOTIF 1 (Left, x = 155..585): Self-Healing Node Chain (Stability) ───
  const m1Cx = 370;
  const chainY = 395;
  const nodeXs = [195, 282, 370, 458, 545];
  const nodeS = 48;
  const faultBlend = ramp(f, 610, 34); // hardware faults @648
  const healOn = ramp(f, 730, 42); // bypass arc heals around faulted node
  const weightTick = ramp(f, 820, 36); // weights change every iteration @822

  // Horizontal chain links (skipping faulted segment smoothly as bypass takes over).
  for (let i = 0; i < 4; i++) {
    const xA = nodeXs[i] + nodeS * 0.5;
    const xB = nodeXs[i + 1] - nodeS * 0.5;
    const broken = i === 1 || i === 2 ? faultBlend : 0;
    const linkA = a1 * mix(0.85, 0.2, broken);
    g.line([xA, chainY, xB, chainY], P.white, 1.8, linkA, false, false);
  }

  // Standby bypass node floating cleanly above node #2 (index 2).
  const standbyY = chainY - 148;
  const bypassL: XY[] = [
    [nodeXs[1], chainY - nodeS * 0.5],
    [nodeXs[1], standbyY],
    [nodeXs[2] - nodeS * 0.5, standbyY],
  ];
  const bypassR: XY[] = [
    [nodeXs[2] + nodeS * 0.5, standbyY],
    [nodeXs[3], standbyY],
    [nodeXs[3], chainY - nodeS * 0.5],
  ];
  if (healOn > 0.01) {
    ortho(g, trace(bypassL, healOn), P.green, 2.0, a1 * healOn, true, true);
    ortho(g, trace(bypassR, healOn), P.green, 2.0, a1 * healOn, true, true);
    jewelBox(
      g,
      [nodeXs[2] - nodeS * 0.5, standbyY - nodeS * 0.5, nodeS, nodeS],
      P.green,
      P.blue,
      a1 * healOn,
      {dir: 'y', fillA: 0.88, line: P.white, st: 1.15, main: true},
    );
    ink(g, 'S', nodeXs[2], standbyY + 2, 22, a1 * healOn, P.bg, 'center', 'anchor', 700);
  }

  // Five chain nodes: node #2 smoothly cross-fades Jewel Cyan -> Coral on fault.
  nodeXs.forEach((nx, idx) => {
    const bx: [number, number, number, number] = [nx - nodeS * 0.5, chainY - nodeS * 0.5, nodeS, nodeS];
    if (idx === 2) {
      blendJewelBox(g, bx, JEWEL.cyan, JEWEL.coral, faultBlend, a1 * mix(1, 0.55, healOn * 0.5), {
        dir: 'y',
        fillA: 0.86,
        line: P.white,
        st: 1.15,
        main: true,
      });
      // Clean X mark fading in on faulted node.
      const xA = a1 * faultBlend * 0.9;
      g.line([nx - 10, chainY - 10, nx + 10, chainY + 10], P.white, 2.0, xA);
      g.line([nx + 10, chainY - 10, nx - 10, chainY + 10], P.white, 2.0, xA);
    } else {
      jewelBox(g, bx, P.lightCyan, P.blue, a1, {dir: 'y', fillA: 0.86, line: P.white, st: 1.15, main: true});
    }
  });

  // Unbroken multi-hour trajectory ribbon below nodes.
  const trajY = 552;
  const trajLen = 380;
  const trajX0 = m1Cx - trajLen * 0.5;
  jewelBox(g, [trajX0, trajY, trajLen, 26], P.blue, P.lightCyan, a1 * 0.88, {
    dir: 'x',
    fillA: 0.82,
    line: P.white,
    st: 1.1,
    main: true,
  });
  // Restrained hero pulse showing continuous trajectory preservation (Hero Dot #1).
  const u1 = cycle(f, 110, 0);
  const bypassLiftY = mix(chainY, standbyY, healOn);
  const activeRoute: XY[] = [
    [nodeXs[0], chainY],
    [nodeXs[1], chainY],
    [nodeXs[1], bypassLiftY],
    [nodeXs[3], bypassLiftY],
    [nodeXs[3], chainY],
    [nodeXs[4], chainY],
  ];
  heroDot(g, activeRoute, u1, P.gold, a1 * 0.96, 5.4, 6);

  // Subtle math tag for per-iteration weight churn.
  tex(g, `${col(P.cyan, 'v_k')} \\to ${col(P.gold, 'v_{k+1}')}`, m1Cx, 616, 26, {
    a: a1 * mix(0.55, 1, weightTick),
    write: 1,
  });

  ink(g, 'Stability', m1Cx, 690, 28, a1, P.white, 'center', 'anchor', 700);
  ink(g, '稳定性', m1Cx, 728, 21, a1 * 0.8, P.cyan);

  // ── MOTIF 2 (Center, x = 735..1185): Spiky Burst Wave Smoothing Out ─────
  const m2X0 = 745;
  const m2W = 430;
  const m2Y0 = 582;
  const m2H = 352;
  const m2Cx = m2X0 + m2W * 0.5;

  axesGrid(g, m2X0, m2Y0, m2W, m2H, 4, a2);

  // Smooth morph from spiky bursty tool-return wave -> smoothed co-optimized capacity wave!
  const smoothMorph = ramp(f, 1710, 68); // co-optimize deeply @1758..1788
  const nPts = 64;
  const spikyFn = (u: number) =>
    0.16 +
    0.76 * Math.exp(-Math.pow((u - 0.24) / 0.055, 2)) +
    0.82 * Math.exp(-Math.pow((u - 0.56) / 0.048, 2)) +
    0.64 * Math.exp(-Math.pow((u - 0.84) / 0.06, 2));
  const smoothFn = (u: number) =>
    0.46 + 0.14 * Math.sin(u * Math.PI * 2 - 0.4) + 0.08 * Math.cos(u * Math.PI * 3);

  const wavePts: XY[] = Array.from({length: nPts + 1}, (_, i) => {
    const u = i / nPts;
    const val = mix(spikyFn(u), smoothFn(u), smoothMorph);
    return [m2X0 + m2W * u, m2Y0 - m2H * clamp(val)];
  });

  // Luminous vertical gradient area under wave (cross-fading coral -> cyan smoothly!).
  const areaPts: XY[] = [[m2X0, m2Y0], ...wavePts, [m2X0 + m2W, m2Y0]];
  if (1 - smoothMorph > 0.01) {
    g.poly(areaPts, {
      fill: P.coral,
      fill2: P.bg,
      a: a2 * (1 - smoothMorph) * 0.42,
      fillAlpha: 1,
      st: 0,
      main: false,
    });
    g.path(wavePts, P.coral, 2.8, a2 * (1 - smoothMorph), true);
  }
  if (smoothMorph > 0.01) {
    g.poly(areaPts, {
      fill: P.lightCyan,
      fill2: P.bg,
      a: a2 * smoothMorph * 0.42,
      fillAlpha: 1,
      st: 0,
      main: false,
    });
    g.path(wavePts, P.cyan, 2.8, a2 * smoothMorph, true);
  }

  // Quiet reference mean capacity hairline.
  const capY = m2Y0 - m2H * 0.52;
  g.line([m2X0, capY, m2X0 + m2W, capY], P.green, 1.4, a2 * 0.72, false, false, true);

  // Tiny skewed expert bar strip under x-axis hinting at MOPD experts (@1470).
  const expertHint = ramp(f, 1460, 36);
  for (let i = 0; i < 8; i++) {
    const bh = 38 / Math.pow(i + 1, 0.75);
    const bx = m2X0 + 18 + i * 24;
    jewelBox(g, [bx, m2Y0 + 14 + (38 - bh), 16, bh], P.purple, P.magenta, a2 * mix(0.28, 0.88, expertHint), {
      dir: 'y',
      fillA: 0.86,
      line: P.white,
      st: 0.9,
      main: false,
    });
  }
  ink(g, '40+ Experts', m2X0 + 236, m2Y0 + 38, 20, a2 * mix(0.35, 0.85, expertHint), P.magenta, 'left');

  ink(g, 'Efficiency', m2Cx, 690, 28, a2, P.white, 'center', 'anchor', 700);
  ink(g, '效率', m2Cx, 728, 21, a2 * 0.8, P.orange);

  // ── MOTIF 3 (Right, x = 1335..1765): Clean Proxy Bridge for Black-Box Harnesses ──
  const m3Cx = 1550;
  const bbX = 1350;
  const bbY = 290;
  const bbW = 165;
  const bbH = 225;

  // Black-box external agent monolith (deep dark gradient core, crisp purple border).
  jewelBox(g, [bbX, bbY, bbW, bbH], P.purple, P.bg, a3, {dir: 'y', fillA: 0.24, line: P.purple, st: 1.8, main: true});
  ink(g, 'Black-Box', bbX + bbW * 0.5, bbY + 64, 22, a3, P.purple, 'center', 'anchor', 700);
  ink(g, 'Claude Code', bbX + bbW * 0.5, bbY + 116, 20, a3 * 0.88, P.white);
  ink(g, 'Codex', bbX + bbW * 0.5, bbY + 156, 20, a3 * 0.88, P.white);

  // Clean proxy adapter ring (luminous gold -> orange jewel bar — zero intrusion!).
  const prX = 1556;
  const prY = 325;
  const prW = 48;
  const prH = 155;
  jewelBox(g, [prX, prY, prW, prH], P.gold, P.orange, a3, {dir: 'y', fillA: 0.88, line: P.white, st: 1.15, main: true});
  surround(g, [prX - 8, prY - 10, prW + 16, prH + 20], P.gold, a3 * ramp(f, 2060, 40), 1.5, false, true);

  // RL Stack target monolith.
  const rlX = 1645;
  const rlY = 315;
  const rlW = 115;
  const rlH = 175;
  jewelBox(g, [rlX, rlY, rlW, rlH], P.green, P.blue, a3, {dir: 'y', fillA: 0.86, line: P.white, st: 1.15, main: true});
  ink(g, 'Forge', rlX + rlW * 0.5, rlY + 72, 24, a3, P.bg, 'center', 'anchor', 700);
  ink(g, 'RL', rlX + rlW * 0.5, rlY + 106, 22, a3, P.bg, 'center', 'anchor', 700);

  // Clean bidirectional bridge conduits + travelling pulses across proxy.
  const pTop: XY[] = [
    [bbX + bbW, bbY + 78],
    [prX, bbY + 78],
  ];
  const pTop2: XY[] = [
    [prX + prW, bbY + 78],
    [rlX, bbY + 78],
  ];
  const pBot: XY[] = [
    [rlX, bbY + 144],
    [prX + prW, bbY + 144],
  ];
  const pBot2: XY[] = [
    [prX, bbY + 144],
    [bbX + bbW, bbY + 144],
  ];
  g.line([pTop[0][0], pTop[0][1], pTop[1][0], pTop[1][1]], P.white, 1.8, a3 * 0.85, true);
  g.line([pTop2[0][0], pTop2[0][1], pTop2[1][0], pTop2[1][1]], P.white, 1.8, a3 * 0.85, true);
  g.line([pBot[0][0], pBot[0][1], pBot[1][0], pBot[1][1]], P.gold, 1.8, a3 * 0.85, true);
  g.line([pBot2[0][0], pBot2[0][1], pBot2[1][0], pBot2[1][1]], P.gold, 1.8, a3 * 0.85, true);

  const bridgeFullTop: XY[] = [
    [bbX + bbW, bbY + 78],
    [rlX, bbY + 78],
  ];
  const bridgeFullBot: XY[] = [
    [rlX, bbY + 144],
    [bbX + bbW, bbY + 144],
  ];
  heroDot(g, bridgeFullTop, cycle(f, 96, 0.1), P.cyan, a3, 5.2, 6);
  matteDot(g, bridgeFullBot, cycle(f, 96, 0.6), P.gold, a3, 4.6);

  braceH(g, prX - 8, prX + prW + 8, prY + prH + 20, 1, P.gold, a3 * 0.9, 12);
  ink(g, 'Zero-Intrusion Proxy', m3Cx + 30, prY + prH + 56, 20, a3 * 0.9, P.gold);

  ink(g, 'Flexibility', m3Cx, 690, 28, a3, P.white, 'center', 'anchor', 700);
  ink(g, '零侵入', m3Cx, 728, 21, a3 * 0.8, P.purple);
};

// ── Scene 2 · forge_overall_architecture_fig20 (2173f, stable=[1003, 1847]) ─
export const forgeArchitectureFig20: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  cite(g, 'Fig 20', env);

  // Beat-locked spotlight weights synced to realigned 2173f word timings:
  // Colocated overview: @198..540
  // RL Scheduler: @576..670
  // Vision Encoder + Trainer: @906..1055
  // Prefill <-> Regular Decode hot-switch: @1062..1260
  // Fast MegaEngine: @1284..1540
  // OPD Expert Nodes: @1644..1755
  // Checkpoint Service: @1764..1855
  // DRAM+SSD Pool: @1860..1990
  // Standby Pool: @2004..2095
  // AFlow Gateway: @2106..2173
  const overview = fall(f, 545, 34) * 0.78;
  const finaleOn = ramp(f, 2040, 48);

  const fSched = ramp(f, 550, 30) * fall(f, 885, 32);
  const fVision = ramp(f, 895, 30) * fall(f, 1058, 30);
  const fPD = ramp(f, 1055, 30) * fall(f, 1275, 30);
  const fFast = ramp(f, 1275, 30) * fall(f, 1580, 34);
  const fTrainer = ramp(f, 340, 32) * fall(f, 545, 32);
  const fOpd = ramp(f, 1610, 30) * fall(f, 1755, 28);
  const fCkpt = ramp(f, 1745, 30) * fall(f, 1860, 28);
  const fDram = ramp(f, 1850, 30) * fall(f, 1995, 28);
  const fStandby = ramp(f, 1985, 28) * fall(f, 2095, 26);
  const fAflow = ramp(f, 2080, 28);

  const wSched = Math.max(overview * 0.72, fSched, finaleOn * 0.82);
  const wVision = Math.max(overview, fVision, finaleOn * 0.82);
  const wPD = Math.max(overview, fPD, finaleOn * 0.82);
  const wFast = Math.max(overview, fFast, finaleOn * 0.82);
  const wTrainer = Math.max(overview * 0.85, fTrainer, fVision * 0.86, finaleOn * 0.85);
  const wOpd = Math.max(fOpd, ramp(f, 1610, 30) * 0.74);
  const wCkpt = Math.max(fCkpt, ramp(f, 1745, 30) * 0.78);
  const wDram = Math.max(fDram, ramp(f, 1850, 30) * 0.78);
  const wStandby = Math.max(fStandby, ramp(f, 1985, 28) * 0.82);
  const wAflow = Math.max(overview * 0.55, fAflow);

  const aSched = env * spot(wSched, 0.32);
  const aVision = env * spot(wVision, 0.32);
  const aPD = env * spot(wPD, 0.32);
  const aFast = env * spot(wFast, 0.32);
  const aTrainer = env * spot(wTrainer, 0.34);
  const aOpd = env * spot(wOpd, 0.3);
  const aCkpt = env * spot(wCkpt, 0.3);
  const aDram = env * spot(wDram, 0.3);
  const aStandby = env * spot(wStandby, 0.3);
  const aAflow = env * spot(wAflow, 0.3);

  // ── 1. Top Central RL Scheduler ─────────────────────────────────────────
  const scBox: [number, number, number, number] = [740, 96, 440, 68];
  jewelBox(g, scBox, P.gold, P.orange, aSched, {dir: 'x', fillA: 0.9, line: P.white, st: 1.25, main: true});
  ink(g, 'RL Scheduler', 960, 131, 25, aSched, P.bg, 'center', 'anchor', 700);
  surround(g, [scBox[0] - 8, scBox[1] - 8, scBox[2] + 16, scBox[3] + 16], P.gold, env * fSched * 0.85, 1.5, false);

  // Quiet orthogonal control drops from RL Scheduler (well right of left-aligned pool label!).
  ortho(
    g,
    [
      [850, 164],
      [850, 232],
    ],
    P.gold,
    1.6,
    aSched * 0.78,
    true,
  );
  ortho(
    g,
    [
      [1070, 164],
      [1070, 232],
    ],
    P.gold,
    1.6,
    aSched * 0.78,
    true,
  );
  ortho(
    g,
    [
      [1180, 130],
      [1595, 130],
      [1595, 226],
    ],
    P.gold,
    1.5,
    Math.max(aSched, aOpd) * 0.65,
    true,
    true,
  );

  // ── 2. Center Hero: 3D Perspective Forge Colocated Accelerator Pool ─────
  // Sculptural 3D perspective accelerator deck (cinema3d.ts) enclosing all 4 inner blocks cleanly
  // with smooth adjacent-hue facets (zero per-row dark striping) and crisp 3D chassis bevel!
  const poolCam = makeCam3D({
    yaw: -0.04 + 0.024 * Math.sin(f / 260),
    pitch: 1.06,
    dist: 9.2,
    cx: 872,
    cy: 506,
    scale: 1360,
    target: [0, 0, 0],
  });
  const p3 = (u: number, v: number, z: number): XY => {
    const q = poolCam.project([u, v, z]);
    return [q.x, q.y];
  };

  // Painter-sorted 3D accelerator substrate + raised EPD & Trainer sub-decks (smooth adjacent hues!).
  drawSurfaces3D(g, poolCam, [
    {
      fn: () => 0.0,
      uRange: [-3.08, 3.08],
      vRange: [-1.85, 2.15],
      opts: {
        nu: 10,
        nv: 6,
        color: P.blue,
        color2: P.lightCyan,
        wireColor: P.blue,
        wireSt: 0.75,
        a: env * 0.14,
        shadeStrength: 0.22,
        yMaxScreen: 778,
        main: false,
      },
    },
    {
      fn: () => 0.08,
      uRange: [-2.88, 0.56],
      vRange: [-1.68, 1.98],
      opts: {
        nu: 6,
        nv: 5,
        color: P.lightCyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: env * 0.1,
        shadeStrength: 0.2,
        yMaxScreen: 772,
        main: false,
      },
    },
    {
      fn: () => 0.08,
      uRange: [0.84, 2.88],
      vRange: [-1.68, 1.98],
      opts: {
        nu: 4,
        nv: 5,
        color: P.orange,
        color2: P.coral,
        wireColor: P.gold,
        wireSt: 0.65,
        a: env * 0.1,
        shadeStrength: 0.2,
        yMaxScreen: 772,
        main: false,
      },
    },
  ]);

  // 3D extruded front chassis bevel skirt (z = 0.0 -> -0.22) + crisp 3D perimeter frame via g.path (zero line-thru!).
  g.poly(
    [p3(-3.08, -1.85, 0.0), p3(3.08, -1.85, 0.0), p3(3.08, -1.85, -0.22), p3(-3.08, -1.85, -0.22)],
    {fill: P.blue, fill2: P.bg, line: P.lightCyan, st: 1.15, a: env * 0.72, fillAlpha: 0.52, main: false},
  );
  g.path(
    [p3(-3.08, -1.85, 0.0), p3(3.08, -1.85, 0.0), p3(3.08, 2.15, 0.0), p3(-3.08, 2.15, 0.0), p3(-3.08, -1.85, 0.0)],
    P.lightCyan,
    1.35,
    env * 0.68,
    true,
  );
  // Placed cleanly above top-left corner of 3D deck (well clear of vertical drop at x=850!).
  ink(g, 'Colocated Accelerator Pool', 444, 212, 20, env * 0.82, P.lightCyan, 'left');
  ink(g, '共址算力池', 444, 804, 20, env * 0.72, P.gloss, 'left');

  // EPD Rollout Column (x = 468..942)
  // 2a. Vision Encoder
  const veBox: [number, number, number, number] = [468, 268, 474, 96];
  jewelBox(g, veBox, P.lightCyan, P.blue, aVision, {dir: 'x', fillA: 0.88, line: P.white, st: 1.15, main: true});
  ink(g, 'Vision Encoder', 705, 304, 24, aVision, P.bg, 'center', 'anchor', 700);
  ink(g, 'Shared with Trainer', 705, 338, 20, aVision * 0.9, P.bg);
  surround(g, [veBox[0] - 8, veBox[1] - 8, veBox[2] + 16, veBox[3] + 16], P.gold, env * fVision * 0.85, 1.5, false);

  // 2b. Prefill <-> Regular Decode (animated in-place hot-switch!)
  const pfBox: [number, number, number, number] = [468, 422, 208, 122];
  const dcBox: [number, number, number, number] = [734, 422, 208, 122];
  const swapPhase = ramp(f, 1140, 50) * pulse(f, 90, 0);
  blendJewelBox(g, pfBox, JEWEL.cyan, JEWEL.teal, swapPhase * 0.25, aPD, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.15,
    main: true,
  });
  blendJewelBox(g, dcBox, JEWEL.teal, JEWEL.cyan, swapPhase * 0.25, aPD, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'Prefill', 572, 470, 25, aPD, P.bg, 'center', 'anchor', 700);
  ink(g, '预填充', 572, 506, 20, aPD * 0.9, P.bg);
  ink(g, 'Regular Decode', 838, 470, 23, aPD, P.bg, 'center', 'anchor', 700);
  ink(g, '常规解码', 838, 506, 20, aPD * 0.9, P.bg);
  surround(g, [460, 414, 490, 138], P.gold, env * fPD * 0.85, 1.5, false);

  // Clean bidirectional hot-switch arrows between Prefill and Decode.
  g.line([680, 468, 728, 468], P.white, 2.0, aPD, true);
  g.line([728, 498, 680, 498], P.white, 2.0, aPD, true);
  ink(g, 'Hot-Switch', 705, 566, 20, aPD * 0.9, P.lightCyan);

  // 2c. Fast MegaEngine (dedicated low-latency long-tail tier)
  const fmBox: [number, number, number, number] = [468, 622, 474, 112];
  jewelBox(g, fmBox, P.gold, P.orange, aFast, {dir: 'x', fillA: 0.9, line: P.white, st: 1.2, main: true});
  ink(g, 'Fast MegaEngine', 705, 664, 26, aFast, P.bg, 'center', 'anchor', 700);
  ink(g, 'Low-Latency Long-Tail Decode', 705, 702, 20, aFast * 0.9, P.bg);
  surround(g, [fmBox[0] - 8, fmBox[1] - 8, fmBox[2] + 16, fmBox[3] + 16], P.gold, env * fFast * 0.9, 1.5, false);

  // Subtle vertical EPD flow lines.
  g.line([572, 364, 572, 420], P.lightCyan, 1.6, Math.max(aVision, aPD) * 0.8, true);
  g.line([838, 544, 838, 620], P.gold, 1.6, Math.max(aPD, aFast) * 0.8, true);

  // 2d. Colocated Trainer slab (x = 1020..1275) with luminous coral->orange gradient + GPU mosaic accents.
  const trBox: [number, number, number, number] = [1020, 268, 255, 466];
  jewelBox(g, trBox, P.orange, P.coral, aTrainer, {dir: 'y', fillA: 0.86, line: P.white, st: 1.2, main: true});
  // Subtle shimmering 2x3 GPU tile bands cleanly above & below the centered Trainer label (zero text overlap!).
  for (let band = 0; band < 2; band++) {
    const baseY = band === 0 ? 292 : 576;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const tx = 1044 + c * 72;
        const ty = baseY + r * 62;
        const ph = pulse(f, 108, (band * 6 + r * 3 + c) * 0.13);
        jewelBox(g, [tx, ty, 60, 48], P.gold, P.orange, aTrainer * mix(0.2, 0.42, ph), {
          dir: 'y',
          fillA: 0.52,
          line: P.white,
          st: 0.85,
          main: false,
        });
      }
    }
  }
  ink(g, 'Trainer', 1148, 476, 28, aTrainer, P.bg, 'center', 'anchor', 700);
  ink(g, '分布式训练', 1148, 516, 21, aTrainer * 0.92, P.bg);
  surround(g, [trBox[0] - 8, trBox[1] - 8, trBox[2] + 16, trBox[3] + 16], P.gold, env * fTrainer * 0.85, 1.5, false);

  // Shared Vision Encoder -> Trainer link + Colocated Rollout <-> Trainer role flip.
  g.line([942, 316, 1018, 316], P.lightCyan, 1.8, Math.max(aVision, aTrainer) * 0.85, true);
  g.line([1018, 336, 942, 336], P.lightCyan, 1.8, Math.max(aVision, aTrainer) * 0.85, true);
  g.line([946, 483, 1016, 483], P.white, 1.8, Math.max(aPD, aTrainer) * 0.72, true, false, true);
  g.line([1016, 505, 946, 505], P.white, 1.8, Math.max(aPD, aTrainer) * 0.72, true, false, true);

  // ── 3. Left Column: AFlow Sandboxes + Inference Gateway ─────────────────
  const afBox: [number, number, number, number] = [115, 290, 240, 118];
  const gwBox: [number, number, number, number] = [115, 486, 240, 118];
  jewelBox(g, afBox, P.purple, P.magenta, aAflow, {dir: 'y', fillA: 0.84, line: P.white, st: 1.15, main: true});
  ink(g, 'AFlow Sandboxes', 235, 336, 23, aAflow, P.white, 'center', 'anchor', 700);
  ink(g, 'Agent Environments', 235, 372, 20, aAflow * 0.88, P.white);

  jewelBox(g, gwBox, P.purple, P.bg, aAflow, {dir: 'y', fillA: 0.56, line: P.purple, st: 1.35, main: true});
  ink(g, 'AFlow Gateway', 235, 532, 23, aAflow, P.white, 'center', 'anchor', 700);
  ink(g, 'Inference Router', 235, 568, 20, aAflow * 0.88, P.white);
  surround(g, [gwBox[0] - 8, gwBox[1] - 8, gwBox[2] + 16, gwBox[3] + 16], P.gold, env * fAflow * 0.85, 1.5, false);

  g.line([235, 408, 235, 484], P.purple, 1.8, aAflow, true);
  ortho(
    g,
    [
      [355, 545],
      [405, 545],
      [405, 483],
      [466, 483],
    ],
    P.purple,
    1.8,
    aAflow,
    true,
  );
  ortho(
    g,
    [
      [405, 545],
      [405, 678],
      [466, 678],
    ],
    P.purple,
    1.6,
    aAflow * 0.85,
    true,
  );

  // ── 4. Right Column: OPD, Checkpoint Service, DRAM+SSD, Standby ─────────
  const rx = 1405;
  const rw = 395;
  const rh = 104;
  const opdBox: [number, number, number, number] = [rx, 228, rw, rh];
  const ckBox: [number, number, number, number] = [rx, 374, rw, rh];
  const drBox: [number, number, number, number] = [rx, 520, rw, rh];
  const stBox: [number, number, number, number] = [rx, 666, rw, rh];

  jewelBox(g, opdBox, P.purple, P.magenta, aOpd, {dir: 'x', fillA: 0.84, line: P.white, st: 1.15, main: true});
  ink(g, 'OPD Expert Nodes', rx + rw * 0.5, 266, 24, aOpd, P.white, 'center', 'anchor', 700);
  ink(g, 'Multi-Teacher Scoring', rx + rw * 0.5, 302, 20, aOpd * 0.88, P.white);
  surround(g, [opdBox[0] - 8, opdBox[1] - 8, opdBox[2] + 16, opdBox[3] + 16], P.gold, env * fOpd * 0.85, 1.5, false);

  jewelBox(g, ckBox, P.blue, P.lightCyan, aCkpt, {dir: 'x', fillA: 0.88, line: P.white, st: 1.15, main: true});
  ink(g, 'Checkpoint Service', rx + rw * 0.5, 412, 24, aCkpt, P.bg, 'center', 'anchor', 700);
  ink(g, 'Unified Weight & Format Hub', rx + rw * 0.5, 448, 20, aCkpt * 0.9, P.bg);
  surround(g, [ckBox[0] - 8, ckBox[1] - 8, ckBox[2] + 16, ckBox[3] + 16], P.gold, env * fCkpt * 0.85, 1.5, false);

  jewelBox(g, drBox, P.blue, P.green, aDram, {dir: 'x', fillA: 0.86, line: P.white, st: 1.15, main: true});
  ink(g, 'DRAM + SSD Pool', rx + rw * 0.5, 558, 24, aDram, P.bg, 'center', 'anchor', 700);
  ink(g, 'Distributed RDMA Storage', rx + rw * 0.5, 594, 20, aDram * 0.9, P.bg);
  surround(g, [drBox[0] - 8, drBox[1] - 8, drBox[2] + 16, drBox[3] + 16], P.gold, env * fDram * 0.85, 1.5, false);

  jewelBox(g, stBox, P.axis, P.bg, aStandby, {dir: 'y', fillA: 0.34, line: P.gloss, st: 1.4, main: true});
  ink(g, 'Standby Node Pool', rx + rw * 0.5, 704, 24, aStandby, P.white, 'center', 'anchor', 700);
  ink(g, 'Preemptible Failover', rx + rw * 0.5, 740, 20, aStandby * 0.84, P.gloss);
  surround(g, [stBox[0] - 8, stBox[1] - 8, stBox[2] + 16, stBox[3] + 16], P.gold, env * fStandby * 0.85, 1.5, false);

  // Clean orthogonal weight/storage pipes linking Trainer <-> Checkpoint Service <-> OPD/DRAM/Standby.
  const pipeTrCk: XY[] = [
    [1275, 426],
    [rx - 2, 426],
  ];
  g.line([pipeTrCk[0][0], pipeTrCk[0][1], pipeTrCk[1][0], pipeTrCk[1][1]], P.cyan, 2.0, Math.max(aTrainer, aCkpt), true);
  g.line([rx + rw * 0.5, 374, rx + rw * 0.5, 334], P.magenta, 1.8, Math.max(aOpd, aCkpt), true);
  g.line([rx + rw * 0.5, 478, rx + rw * 0.5, 518], P.lightCyan, 1.8, Math.max(aCkpt, aDram), true);
  g.line([rx + rw * 0.5, 518, rx + rw * 0.5, 478], P.lightCyan, 1.8, Math.max(aCkpt, aDram), true);
  ortho(
    g,
    [
      [rx, 718],
      [1345, 718],
      [1345, 650],
      [1277, 650],
    ],
    P.gloss,
    1.5,
    aStandby * 0.85,
    true,
    true,
  );

  // Living data pulses (2 restrained heroDots glow=6 + 1 matteDot) once Checkpoint Service activates (@1745+).
  const livePulse = ramp(f, 1755, 46);
  if (livePulse > 0.02) {
    heroDot(g, pipeTrCk, cycle(f, 80, 0.0), P.gold, livePulse * env, 5.2, 6);
    heroDot(
      g,
      [
        [355, 545],
        [405, 545],
        [405, 483],
        [466, 483],
      ],
      cycle(f, 92, 0.35),
      P.purple,
      livePulse * env,
      5.0,
      6,
    );
    matteDot(
      g,
      [
        [rx + rw * 0.5, 520],
        [rx + rw * 0.5, 332],
      ],
      cycle(f, 100, 0.65),
      P.cyan,
      livePulse * env,
      4.6,
    );
  }
};

// ── Scene 3 · rl_and_opd_iteration_timeline_fig21 (2503f, stable=[1164, 2128]) ─
export const iterationTimelineFig21: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  cite(g, 'Fig 21', env);

  // Timeline x-coordinates (x = 270..1790, width = 1520px).
  const x0 = 270;
  const x1 = 1790;
  const W = x1 - x0;
  const xRep = x0 + W * 0.2; // 574: end of All-Prefill
  const xDyn = x0 + W * 0.56; // 1121: end of Dynamic P/D
  const xTrn = x0 + W * 0.88; // 1608: end of Semi-Async Trainer + Fast MegaEngine
  // xTrn..x1 (1608..1790): Weight Sync (WS)

  // Continuous playhead smoothly synced to realigned 2503f narration beats:
  // 0..420: intro glide (0 -> 0.04)
  // 430..700: All-Prefill (0.04 -> 0.20)
  // 705..1110: Dynamic P/D + early stragglers (0.20 -> 0.56)
  // 1125..2030: Semi-Async Trainer + Fast MegaEngine KV migration (0.56 -> 0.88)
  // 2045..2465: OPD parallel + WS (0.88 -> 1.00)
  const phU =
    0.04 * lin(f, 40, 380) +
    0.16 * lin(f, 430, 270) +
    0.36 * lin(f, 705, 400) +
    0.32 * lin(f, 1125, 900) +
    0.12 * lin(f, 2045, 420);
  const phX = mix(x0, x1, clamp(phU));

  // Smooth stage spotlight weights (1.0 active vs 0.24 dimmed, zero hard switches!).
  const introOverview = fall(f, 420, 36) * 0.78;
  const sAllP = ramp(f, 425, 32) * fall(f, 695, 34);
  const sDyn = ramp(f, 700, 32) * fall(f, 1115, 34);
  const sSemi = ramp(f, 1120, 34) * fall(f, 2035, 36);
  const sOpd = ramp(f, 2040, 34);

  const aAllP = env * spot(Math.max(introOverview, sAllP), 0.24);
  const aDyn = env * spot(Math.max(introOverview, sDyn), 0.24);
  const aSemi = env * spot(Math.max(introOverview, sSemi), 0.24);
  const aWS = env * spot(Math.max(introOverview, sOpd * 0.85), 0.24);
  const aOpdRow = env * spot(Math.max(introOverview * 0.65, sOpd), 0.24);

  // Subtle horizontal time axis at top (y = 136) and quiet vertical phase boundary hairlines.
  g.line([x0, 136, x1, 136], P.gloss, 1.4, env * 0.72, true);
  ink(g, 'Iteration Time  t', x1, 108, 21, env * 0.72, P.gloss, 'right');

  for (const bx of [xRep, xDyn, xTrn]) {
    g.line([bx, 136, bx, 756], P.axis, 1.0, env * 0.34, false, false, true);
  }

  // ── UPPER RIBBON: Standard RL Iteration (y = 190..428) ──────────────────
  ink(g, 'Standard RL', 244, 232, 24, env * 0.94, P.white, 'right', 'anchor', 700);
  ink(g, '标准迭代', 244, 266, 20, env * 0.7, P.gloss, 'right');

  ink(g, 'Fast Lane', 244, 376, 22, env * 0.9, P.gold, 'right', 'anchor', 700);
  ink(g, 'MegaEngine', 244, 406, 20, env * 0.7, P.gloss, 'right');

  const r1Y = 190;
  const r1H = 112;
  const r2Y = 336;
  const r2H = 92;

  // Phase 1: All-Prefill (x0..xRep)
  jewelBox(g, [x0, r1Y, xRep - x0 - 4, r1H], P.blue, P.lightCyan, aAllP, {
    dir: 'x',
    fillA: 0.88,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'All-Prefill', (x0 + xRep) * 0.5, r1Y + 44, 24, aAllP, P.bg, 'center', 'anchor', 700);
  ink(g, 'KV Reprefill', (x0 + xRep) * 0.5, r1Y + 78, 20, aAllP * 0.9, P.bg);
  surround(g, [x0 - 6, r1Y - 6, xRep - x0 + 8, r1H + 12], P.gold, env * sAllP * 0.88, 1.5, false);

  // Phase 2: Dynamic P/D Hot-Switch (xRep..xDyn) — luminous interleaved jewel D / P bands
  const dynSegs: readonly [number, number, readonly [string, string], string][] = [
    [0.0, 0.24, JEWEL.teal, 'D'],
    [0.24, 0.44, JEWEL.cyan, 'P'],
    [0.44, 0.72, JEWEL.teal, 'D'],
    [0.72, 0.86, JEWEL.cyan, 'P'],
    [0.86, 1.0, JEWEL.teal, 'D'],
  ];
  const dynW = xDyn - xRep - 4;
  for (const [u0, u1, pairSeg, tag] of dynSegs) {
    const sx = xRep + dynW * u0;
    const sw = dynW * (u1 - u0);
    jewelBox(g, [sx, r1Y, sw, r1H], pairSeg[0], pairSeg[1], aDyn, {
      dir: 'y',
      fillA: 0.88,
      line: P.white,
      st: 1.1,
      main: true,
    });
    ink(g, tag, sx + sw * 0.5, r1Y + r1H * 0.52, 22, aDyn, P.bg, 'center', 'anchor', 700);
  }
  ink(g, 'Dynamic P/D Hot-Switch', (xRep + xDyn) * 0.5, r1Y - 22, 21, aDyn, P.lightCyan, 'center', 'anchor', 700);
  surround(g, [xRep - 4, r1Y - 6, dynW + 8, r1H + 12], P.gold, env * sDyn * 0.88, 1.5, false);

  // Early straggler routing on Fast MegaEngine lane during second half of Dynamic P/D.
  const earlyX0 = mix(xRep, xDyn, 0.36);
  jewelBox(g, [earlyX0, r2Y, xDyn - earlyX0 - 4, r2H], P.gold, P.orange, Math.max(aDyn * 0.88, aSemi * 0.5), {
    dir: 'x',
    fillA: 0.84,
    line: P.white,
    st: 1.1,
    main: true,
  });
  ink(g, 'Early Tail Routing', (earlyX0 + xDyn) * 0.5, r2Y + 48, 21, Math.max(aDyn, aSemi * 0.5), P.bg, 'center', 'anchor', 700);

  // Phase 3: Semi-Async Trainer (xDyn..xTrn) + Parallel Fast MegaEngine Direct KV Migration
  jewelBox(g, [xDyn, r1Y, xTrn - xDyn - 4, r1H], P.coral, P.orange, aSemi, {
    dir: 'x',
    fillA: 0.88,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'Trainer (Semi-Async)', (xDyn + xTrn) * 0.5, r1Y + 44, 24, aSemi, P.bg, 'center', 'anchor', 700);
  ink(g, 'Gradient Update', (xDyn + xTrn) * 0.5, r1Y + 78, 20, aSemi * 0.92, P.bg);

  jewelBox(g, [xDyn, r2Y, xTrn - xDyn - 4, r2H], P.gold, P.orange, aSemi, {
    dir: 'x',
    fillA: 0.9,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, 'Direct KV Migration', (xDyn + xTrn) * 0.5, r2Y + 34, 22, aSemi, P.bg, 'center', 'anchor', 700);
  ink(g, 'Zero Reprefill Straggler Finish', (xDyn + xTrn) * 0.5, r2Y + 66, 20, aSemi * 0.9, P.bg);
  surround(g, [xDyn - 5, r1Y - 6, xTrn - xDyn + 6, r2Y + r2H - r1Y + 12], P.gold, env * sSemi * 0.88, 1.5, false);

  // Crisp curving KV transfer arrow from Dynamic P/D into Fast MegaEngine (@1596 direct KV migration).
  const kvMigrateOn = ramp(f, 1560, 44);
  if (kvMigrateOn > 0.01) {
    g.bezier(
      [xDyn - 36, r1Y + r1H],
      [xDyn - 36, r2Y + 18],
      [xDyn + 18, r1Y + r1H + 14],
      [xDyn + 54, r2Y],
      P.gold,
      {st: 2.2, a: aSemi * kvMigrateOn, t: kvMigrateOn, arrow: true},
    );
  }

  // Crisp LaTeX segment tag floating cleanly below Fast MegaEngine (write 1780..1830, done long before stableFrame=2128!).
  const tagWrite = ramp(f, 1780, 50);
  if (tagWrite > 0.005) {
    tex(
      g,
      `\\left(${col(P.cyan, 'v_s')},\\; ${col(P.gold, '\\log \\pi_{\\text{beh}}')}\\right)`,
      (xDyn + xTrn) * 0.5,
      478,
      30,
      {a: env * mix(0.45, 1, Math.max(sSemi, sOpd * 0.6)), write: tagWrite},
    );
  }

  // Phase 4: Weight Sync (xTrn..x1)
  jewelBox(g, [xTrn, r1Y, x1 - xTrn, r1H], P.purple, P.magenta, aWS, {
    dir: 'y',
    fillA: 0.86,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'WS', (xTrn + x1) * 0.5, r1Y + 46, 25, aWS, P.white, 'center', 'anchor', 700);
  ink(g, '权重同步', (xTrn + x1) * 0.5, r1Y + 80, 20, aWS * 0.9, P.white);

  // ── LOWER RIBBON: OPD Parallel Overlay (y = 586..700) ───────────────────
  // Subtle horizontal separator hairline between Standard RL and OPD overlay.
  g.line([x0, 536, x1, 536], P.axis, 1.0, env * 0.32);

  ink(g, 'OPD Overlay', 244, 636, 24, aOpdRow, P.magenta, 'right', 'anchor', 700);
  ink(g, '多师蒸馏叠加', 244, 672, 20, aOpdRow * 0.78, P.gloss, 'right');

  const r3Y = 586;
  const r3H = 114;
  const opdStart = mix(xRep, xDyn, 0.16);

  // OPD Parallel Expert Scoring (running concurrently with Dynamic P/D)
  jewelBox(g, [opdStart, r3Y, xDyn - opdStart - 4, r3H], P.purple, P.magenta, aOpdRow, {
    dir: 'x',
    fillA: 0.86,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'OPD Expert Scoring (Parallel)', (opdStart + xDyn) * 0.5, r3Y + 44, 23, aOpdRow, P.white, 'center', 'anchor', 700);
  ink(g, '并行专家打分', (opdStart + xDyn) * 0.5, r3Y + 80, 20, aOpdRow * 0.9, P.white);

  // OPD Residual Straggler Decoding during Trainer phase
  jewelBox(g, [xDyn, r3Y, xTrn - xDyn - 4, r3H], P.pink, P.magenta, aOpdRow, {
    dir: 'x',
    fillA: 0.86,
    line: P.white,
    st: 1.15,
    main: true,
  });
  ink(g, 'Residual Straggler Fast Lane', (xDyn + xTrn) * 0.5, r3Y + 44, 23, aOpdRow, P.bg, 'center', 'anchor', 700);
  ink(g, '专家节点兼任残余拖尾解码', (xDyn + xTrn) * 0.5, r3Y + 80, 20, aOpdRow * 0.9, P.bg);

  // Quiet OPD sync cap
  jewelBox(g, [xTrn, r3Y, x1 - xTrn, r3H], P.purple, P.magenta, aOpdRow * 0.76, {
    dir: 'y',
    fillA: 0.68,
    line: P.white,
    st: 1.1,
    main: true,
  });
  ink(g, 'Sync', (xTrn + x1) * 0.5, r3Y + 58, 22, aOpdRow * 0.88, P.white);
  surround(g, [opdStart - 6, r3Y - 6, x1 - opdStart + 12, r3H + 12], P.gold, env * sOpd * 0.88, 1.5, false);

  // ── Clean 3B1B Ruler Playhead (top ruler diamond + gutter ticks ONLY — NEVER slices text!) ──
  // Top ruler diamond & tick along time axis (y = 122..148, well above r1Y - 22 = 168).
  g.line([phX, 122, phX, 148], P.gold, 2.0, env * 0.92, false, false);
  g.poly(
    [
      [phX, 124],
      [phX + 8, 136],
      [phX, 148],
      [phX - 8, 136],
    ],
    {fill: P.gold, fill2: P.orange, line: P.white, st: 1.0, a: env, fillAlpha: 1, main: false},
  );
  // Restrained focal playhead beacon dot (Hero Dot #1, glow=6).
  g.dot(phX, 136, 4.4, P.gold, env * 0.95, false, 6);
  g.dot(phX, 136, 2.0, P.white, env * 0.95, false, 0);
  // Subtle gutter tick between Lane 1 (bottom 302) and Lane 2 (top 336).
  g.line([phX, 308, phX, 330], P.gold, 1.8, env * 0.68, false, false);
  // Subtle gutter tick on the OPD separator hairline (y = 536).
  g.line([phX, 526, phX, 546], P.gold, 1.8, env * 0.68, false, false);
  // Bottom ruler tick & sliding utilization pie gauge (y = 716..748, completely clear of all lanes).
  g.line([phX, 714, phX, 744], P.gold, 1.8, env * 0.78, false, false);
  pieGauge(g, phX, 766, 14, clamp(phU), P.cyan, env * 0.88);
};
