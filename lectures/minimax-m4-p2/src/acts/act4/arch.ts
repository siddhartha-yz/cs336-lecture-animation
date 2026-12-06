// Forge Post-Training Infra (Part 1) · Scenes 1–3:
// 1. three_rl_infra_challenges
// 2. forge_overall_architecture_fig20
// 3. rl_and_opd_iteration_timeline_fig21
// Pure 3Blue1Brown matte vector aesthetic on #000000: zero glow, zero headers, zero glass walls.
import {
  P,
  axesGrid,
  blendBox,
  braceH,
  cite,
  clamp,
  col,
  cycle,
  fall,
  hPath,
  ink,
  lin,
  matteBox,
  matteDot,
  mix,
  mono,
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

// ── Scene 1 · three_rl_infra_challenges (2718f, stable=[1257, 2310]) ────────
export const threeChallenges: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Gentle breathing camera — ultra-calm, authentic 3B1B feel.
  g.camera(1 + 0.008 * Math.sin(f / 320), 0, 0, [960, 440]);

  // Spotlight envelopes locked to Cloud STT beats:
  // First is stability @558, Second is efficiency @1248, Third is flexibility @2004.
  const introEnd = ramp(f, 520, 40);
  const s1Active = ramp(f, 535, 36) * fall(f, 1210, 38);
  const s2Active = ramp(f, 1225, 36) * fall(f, 1970, 38);
  const s3Active = ramp(f, 1985, 36);

  const a1 = env * mix(0.84, spot(s1Active, 0.25), introEnd);
  const a2 = env * mix(0.84, spot(s2Active, 0.25), introEnd);
  const a3 = env * mix(0.84, spot(s3Active, 0.25), introEnd);

  // Centered floating concept header (NOT a slide bar — pure centered typographic anchor).
  ink(g, '2.74T Agentic RL', 960, 88, 36, env * 0.92, P.white, 'center', 'anchor', 700);
  ink(g, 'Stability  ·  Efficiency  ·  Flexibility', 960, 128, 22, env * 0.62, P.gloss);

  // ── MOTIF 1 (Left, x = 155..585): Self-Healing Node Chain (Stability) ───
  const m1Cx = 370;
  const chainY = 395;
  const nodeXs = [195, 282, 370, 458, 545];
  const nodeS = 48;
  const faultBlend = ramp(f, 624, 34); // hardware faults @624
  const healOn = ramp(f, 760, 42); // bypass arc heals around faulted node
  const weightTick = ramp(f, 850, 36); // weights change every iteration @870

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
    matteBox(
      g,
      [nodeXs[2] - nodeS * 0.5, standbyY - nodeS * 0.5, nodeS, nodeS],
      P.green,
      a1 * healOn,
      {fillA: 0.85, line: P.white, st: 1.25, main: true},
    );
    ink(g, 'S', nodeXs[2], standbyY + 2, 22, a1 * healOn, P.bg, 'center', 'anchor', 700);
  }

  // Five chain nodes: node #2 smoothly cross-fades Cyan -> Coral on fault.
  nodeXs.forEach((nx, idx) => {
    const bx: [number, number, number, number] = [nx - nodeS * 0.5, chainY - nodeS * 0.5, nodeS, nodeS];
    if (idx === 2) {
      blendBox(g, bx, P.cyan, P.coral, faultBlend, a1 * mix(1, 0.55, healOn * 0.5), {
        fillA: 0.84,
        line: P.white,
        st: 1.25,
        main: true,
      });
      // Clean X mark fading in on faulted node.
      const xA = a1 * faultBlend * 0.9;
      g.line([nx - 10, chainY - 10, nx + 10, chainY + 10], P.white, 2.0, xA);
      g.line([nx + 10, chainY - 10, nx - 10, chainY + 10], P.white, 2.0, xA);
    } else {
      matteBox(g, bx, P.cyan, a1, {fillA: 0.84, line: P.white, st: 1.25, main: true});
    }
  });

  // Unbroken multi-hour trajectory ribbon below nodes.
  const trajY = 552;
  const trajLen = 380;
  const trajX0 = m1Cx - trajLen * 0.5;
  matteBox(g, [trajX0, trajY, trajLen, 26], P.blue, a1 * 0.85, {fillA: 0.72, line: P.white, st: 1.2, main: true});
  // Smooth travelling matte pulse showing continuous trajectory preservation.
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
  matteDot(g, activeRoute, u1, P.gold, a1 * 0.95, 5.2);

  // Subtle math tag for per-iteration weight churn.
  tex(g, `${col(P.cyan, 'v_k')} \\to ${col(P.gold, 'v_{k+1}')}`, m1Cx, 616, 26, {
    a: a1 * mix(0.55, 1, weightTick),
    write: 1,
  });

  ink(g, 'Stability · 稳定性', m1Cx, 692, 28, a1, P.white, 'center', 'anchor', 700);
  ink(g, 'Online Fault Recovery', m1Cx, 730, 20, a1 * 0.78, P.cyan);

  // ── MOTIF 2 (Center, x = 735..1185): Spiky Burst Wave Smoothing Out ─────
  const m2X0 = 745;
  const m2W = 430;
  const m2Y0 = 582;
  const m2H = 352;
  const m2Cx = m2X0 + m2W * 0.5;

  axesGrid(g, m2X0, m2Y0, m2W, m2H, 4, a2);

  // Smooth morph from spiky bursty tool-return wave -> smoothed co-optimized capacity wave!
  const smoothMorph = ramp(f, 1780, 72); // co-optimize deeply @1878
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

  // Matte filled area under wave (cross-fading coral -> cyan smoothly!).
  const areaPts: XY[] = [[m2X0, m2Y0], ...wavePts, [m2X0 + m2W, m2Y0]];
  if (1 - smoothMorph > 0.01) {
    g.poly(areaPts, {fill: P.coral, a: a2 * (1 - smoothMorph) * 0.34, fillAlpha: 1, st: 0, main: false});
    g.path(wavePts, P.coral, 2.8, a2 * (1 - smoothMorph), true);
  }
  if (smoothMorph > 0.01) {
    g.poly(areaPts, {fill: P.cyan, a: a2 * smoothMorph * 0.34, fillAlpha: 1, st: 0, main: false});
    g.path(wavePts, P.cyan, 2.8, a2 * smoothMorph, true);
  }

  // Quiet reference mean capacity hairline.
  const capY = m2Y0 - m2H * 0.52;
  g.line([m2X0, capY, m2X0 + m2W, capY], P.green, 1.4, a2 * 0.72, false, false, true);

  // Tiny skewed expert bar strip under x-axis hinting at MOPD experts (@1542).
  const expertHint = ramp(f, 1520, 36);
  for (let i = 0; i < 8; i++) {
    const bh = 38 / Math.pow(i + 1, 0.75);
    const bx = m2X0 + 18 + i * 24;
    matteBox(g, [bx, m2Y0 + 14 + (38 - bh), 16, bh], P.magenta, a2 * mix(0.28, 0.85, expertHint), {
      fillA: 0.82,
      line: P.white,
      st: 0.9,
      main: false,
    });
  }
  ink(g, '40+ Experts', m2X0 + 236, m2Y0 + 38, 20, a2 * mix(0.35, 0.85, expertHint), P.magenta, 'left');

  ink(g, 'Efficiency · 效率', m2Cx, 692, 28, a2, P.white, 'center', 'anchor', 700);
  ink(g, 'Heavy Tails & Bursts', m2Cx, 730, 20, a2 * 0.78, P.orange);

  // ── MOTIF 3 (Right, x = 1335..1765): Clean Proxy Bridge for Black-Box Harnesses ──
  const m3Cx = 1550;
  const bbX = 1350;
  const bbY = 290;
  const bbW = 165;
  const bbH = 225;

  // Black-box external agent monolith (matte dark fill, crisp purple border).
  matteBox(g, [bbX, bbY, bbW, bbH], P.bg, a3, {fillA: 1, line: P.purple, st: 2.0, main: true});
  ink(g, 'Black-Box', bbX + bbW * 0.5, bbY + 64, 22, a3, P.purple, 'center', 'anchor', 700);
  ink(g, 'Claude Code', bbX + bbW * 0.5, bbY + 116, 20, a3 * 0.88, P.white);
  ink(g, 'Codex', bbX + bbW * 0.5, bbY + 156, 20, a3 * 0.88, P.white);

  // Clean proxy adapter ring (thin gold SurroundingRectangle — zero intrusion!).
  const prX = 1556;
  const prY = 325;
  const prW = 48;
  const prH = 155;
  matteBox(g, [prX, prY, prW, prH], P.gold, a3, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  surround(g, [prX - 8, prY - 10, prW + 16, prH + 20], P.gold, a3 * ramp(f, 2180, 40), 1.5, false, true);

  // RL Stack target monolith.
  const rlX = 1645;
  const rlY = 315;
  const rlW = 115;
  const rlH = 175;
  matteBox(g, [rlX, rlY, rlW, rlH], P.green, a3, {fillA: 0.82, line: P.white, st: 1.25, main: true});
  ink(g, 'Forge', rlX + rlW * 0.5, rlY + 72, 24, a3, P.bg, 'center', 'anchor', 700);
  ink(g, 'RL', rlX + rlW * 0.5, rlY + 106, 22, a3, P.bg, 'center', 'anchor', 700);

  // Clean bidirectional bridge conduits + travelling matte dots across proxy.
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
  matteDot(g, bridgeFullTop, cycle(f, 96, 0.1), P.cyan, a3, 4.8);
  matteDot(g, bridgeFullBot, cycle(f, 96, 0.6), P.gold, a3, 4.8);

  braceH(g, prX - 8, prX + prW + 8, prY + prH + 20, 1, P.gold, a3 * 0.9, 12);
  ink(g, 'Zero-Intrusion Proxy', m3Cx + 30, prY + prH + 56, 20, a3 * 0.9, P.gold);

  ink(g, 'Flexibility · 零侵入', m3Cx, 692, 28, a3, P.white, 'center', 'anchor', 700);
  ink(g, 'External Harnesses', m3Cx, 730, 20, a3 * 0.78, P.purple);
};

// ── Scene 2 · forge_overall_architecture_fig20 (3161f, stable=[1459, 2687]) ─
export const forgeArchitectureFig20: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  cite(g, 'Fig 20', env);

  // Beat-locked spotlight weights (smooth crossfades, zero jumps):
  // Colocated overview: @210..580
  // RL Scheduler: @600..750
  // Vision Encoder + Trainer: @950..1120
  // Prefill <-> Regular Decode hot-switch: @1125..1370
  // Fast MegaEngine: @1390..1670
  // OPD Expert Nodes: @1750..1885
  // Checkpoint Service: @1890..1975
  // DRAM+SSD Pool: @1980..2150
  // Standby Pool: @2160..2270
  // AFlow Gateway: @2275..2480
  // Full living orchestra: @2490..3161
  const fullOn = ramp(f, 2490, 50);
  const wSched = Math.max(fullOn, ramp(f, 580, 32) * fall(f, 760, 34), ramp(f, 0, 20) * fall(f, 580, 32) * 0.65);
  const wVision = Math.max(fullOn, ramp(f, 940, 32) * fall(f, 1130, 32), fall(f, 580, 32) * 0.75);
  const wPD = Math.max(fullOn, ramp(f, 1125, 32) * fall(f, 1385, 32), fall(f, 580, 32) * 0.75);
  const wFast = Math.max(fullOn, ramp(f, 1390, 32) * fall(f, 1680, 32), fall(f, 580, 32) * 0.75);
  const wTrainer = Math.max(fullOn, ramp(f, 340, 32) * fall(f, 580, 32), ramp(f, 960, 32) * fall(f, 1130, 32) * 0.85);
  const wOpd = Math.max(fullOn, ramp(f, 1745, 30) * fall(f, 1895, 30));
  const wCkpt = Math.max(fullOn, ramp(f, 1890, 30) * fall(f, 1985, 30));
  const wDram = Math.max(fullOn, ramp(f, 1975, 30) * fall(f, 2165, 30));
  const wStandby = Math.max(fullOn, ramp(f, 2155, 30) * fall(f, 2280, 30));
  const wAflow = Math.max(fullOn, ramp(f, 2270, 30) * fall(f, 2510, 30));

  const aSched = env * spot(wSched, 0.27);
  const aVision = env * spot(wVision, 0.25);
  const aPD = env * spot(wPD, 0.25);
  const aFast = env * spot(wFast, 0.25);
  const aTrainer = env * spot(wTrainer, 0.27);
  const aOpd = env * spot(wOpd, 0.25);
  const aCkpt = env * spot(wCkpt, 0.25);
  const aDram = env * spot(wDram, 0.25);
  const aStandby = env * spot(wStandby, 0.25);
  const aAflow = env * spot(wAflow, 0.25);

  // ── 1. Top Central RL Scheduler ─────────────────────────────────────────
  const scBox: [number, number, number, number] = [740, 96, 440, 68];
  matteBox(g, scBox, P.gold, aSched, {fillA: 0.86, line: P.white, st: 1.4, main: true});
  ink(g, 'RL Scheduler · 全局调度器', 960, 131, 24, aSched, P.bg, 'center', 'anchor', 700);

  // Quiet orthogonal control drops from RL Scheduler.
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

  // ── 2. Center Colocated Accelerator Pool (subtle 1px dashed perimeter ONLY) ─
  g.rect([435, 232, 875, 548], P.axis, 1.2, env * 0.52, true, true);
  ink(g, 'Colocated Accelerator Pool · 共址算力池', 872, 212, 20, env * 0.72, P.gloss);

  // EPD Rollout Column (x = 468..942)
  // 2a. Vision Encoder
  const veBox: [number, number, number, number] = [468, 268, 474, 96];
  matteBox(g, veBox, P.blue, aVision, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Vision Encoder', 705, 304, 24, aVision, P.white, 'center', 'anchor', 700);
  ink(g, 'Shared with Trainer · 与训练共享', 705, 338, 20, aVision * 0.88, P.white);

  // 2b. Prefill <-> Regular Decode (animated in-place hot-switch!)
  const pfBox: [number, number, number, number] = [468, 422, 208, 122];
  const dcBox: [number, number, number, number] = [734, 422, 208, 122];
  const swapPhase = ramp(f, 1245, 55) * pulse(f, 90, 0);
  blendBox(g, pfBox, P.cyan, P.green, swapPhase * 0.25, aPD, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  blendBox(g, dcBox, P.green, P.cyan, swapPhase * 0.25, aPD, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Prefill', 572, 470, 25, aPD, P.bg, 'center', 'anchor', 700);
  ink(g, '预填充', 572, 506, 20, aPD * 0.9, P.bg);
  ink(g, 'Regular Decode', 838, 470, 23, aPD, P.bg, 'center', 'anchor', 700);
  ink(g, '常规解码', 838, 506, 20, aPD * 0.9, P.bg);

  // Clean bidirectional hot-switch arrows between Prefill and Decode.
  g.line([680, 468, 728, 468], P.white, 2.0, aPD, true);
  g.line([728, 498, 680, 498], P.white, 2.0, aPD, true);
  ink(g, 'Hot-Switch', 705, 566, 20, aPD * 0.9, P.lightCyan);

  // 2c. Fast MegaEngine (dedicated low-latency long-tail tier)
  const fmBox: [number, number, number, number] = [468, 622, 474, 112];
  matteBox(g, fmBox, P.gold, aFast, {fillA: 0.86, line: P.white, st: 1.35, main: true});
  ink(g, 'Fast MegaEngine', 705, 664, 26, aFast, P.bg, 'center', 'anchor', 700);
  ink(g, 'Low-Latency Long-Tail Decode · 长尾快车道', 705, 702, 20, aFast * 0.9, P.bg);

  // Subtle vertical EPD flow lines.
  g.line([572, 364, 572, 420], P.lightCyan, 1.6, Math.max(aVision, aPD) * 0.8, true);
  g.line([838, 544, 838, 620], P.gold, 1.6, Math.max(aPD, aFast) * 0.8, true);

  // 2d. Colocated Trainer slab (x = 1020..1275)
  const trBox: [number, number, number, number] = [1020, 268, 255, 466];
  matteBox(g, trBox, P.orange, aTrainer, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Trainer', 1148, 476, 28, aTrainer, P.bg, 'center', 'anchor', 700);
  ink(g, '分布式训练', 1148, 516, 21, aTrainer * 0.92, P.bg);

  // Shared Vision Encoder -> Trainer link + Colocated Rollout <-> Trainer role flip.
  g.line([942, 316, 1018, 316], P.lightCyan, 1.8, Math.max(aVision, aTrainer) * 0.85, true);
  g.line([1018, 336, 942, 336], P.lightCyan, 1.8, Math.max(aVision, aTrainer) * 0.85, true);
  g.line([946, 483, 1016, 483], P.white, 1.8, Math.max(aPD, aTrainer) * 0.72, true, false, true);
  g.line([1016, 505, 946, 505], P.white, 1.8, Math.max(aPD, aTrainer) * 0.72, true, false, true);

  // ── 3. Left Column: AFlow Sandboxes + Inference Gateway ─────────────────
  const afBox: [number, number, number, number] = [115, 290, 240, 118];
  const gwBox: [number, number, number, number] = [115, 486, 240, 118];
  matteBox(g, afBox, P.purple, aAflow, {fillA: 0.82, line: P.white, st: 1.25, main: true});
  ink(g, 'AFlow Sandboxes', 235, 336, 23, aAflow, P.white, 'center', 'anchor', 700);
  ink(g, 'Agent Environments', 235, 372, 20, aAflow * 0.86, P.white);

  matteBox(g, gwBox, P.purple, aAflow, {fillA: 0.56, line: P.white, st: 1.25, main: true});
  ink(g, 'AFlow Gateway', 235, 532, 23, aAflow, P.white, 'center', 'anchor', 700);
  ink(g, 'Inference Router', 235, 568, 20, aAflow * 0.86, P.white);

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

  matteBox(g, opdBox, P.magenta, aOpd, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'OPD Expert Nodes', rx + rw * 0.5, 266, 24, aOpd, P.white, 'center', 'anchor', 700);
  ink(g, 'Multi-Teacher Scoring', rx + rw * 0.5, 302, 20, aOpd * 0.88, P.white);

  matteBox(g, ckBox, P.cyan, aCkpt, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Checkpoint Service', rx + rw * 0.5, 412, 24, aCkpt, P.bg, 'center', 'anchor', 700);
  ink(g, 'Unified Weight & Format Hub', rx + rw * 0.5, 448, 20, aCkpt * 0.9, P.bg);

  matteBox(g, drBox, P.lightCyan, aDram, {fillA: 0.8, line: P.white, st: 1.25, main: true});
  ink(g, 'DRAM + SSD Pool', rx + rw * 0.5, 558, 24, aDram, P.bg, 'center', 'anchor', 700);
  ink(g, 'Distributed RDMA Storage', rx + rw * 0.5, 594, 20, aDram * 0.9, P.bg);

  matteBox(g, stBox, P.bg, aStandby, {fillA: 1, line: P.gloss, st: 1.6, main: true});
  ink(g, 'Standby Node Pool', rx + rw * 0.5, 704, 24, aStandby, P.white, 'center', 'anchor', 700);
  ink(g, 'Preemptible Failover · 容错热备', rx + rw * 0.5, 740, 20, aStandby * 0.84, P.gloss);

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

  // Crisp matte living pulses during full architecture finale (@2490+).
  if (fullOn > 0.02) {
    matteDot(g, pipeTrCk, cycle(f, 80, 0.0), P.gold, fullOn * env, 4.8);
    matteDot(
      g,
      [
        [355, 545],
        [405, 545],
        [405, 483],
        [466, 483],
      ],
      cycle(f, 92, 0.35),
      P.purple,
      fullOn * env,
      4.8,
    );
    matteDot(
      g,
      [
        [rx + rw * 0.5, 520],
        [rx + rw * 0.5, 332],
      ],
      cycle(f, 100, 0.65),
      P.cyan,
      fullOn * env,
      4.8,
    );
  }
};

// ── Scene 3 · rl_and_opd_iteration_timeline_fig21 (3201f, stable=[1488, 2721]) ─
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

  // Continuous playhead smoothly synced to narration beats:
  // 0..950: gently glides across intro (0 -> 0.06)
  // 954..1440: All-Prefill (0.06 -> 0.20)
  // 1440..1920: Dynamic P/D + early stragglers (0.20 -> 0.56)
  // 1920..2740: Semi-Async Trainer + Fast MegaEngine KV migration (0.56 -> 0.88)
  // 2740..3150: OPD parallel + WS (0.88 -> 1.00)
  const phU =
    0.06 * lin(f, 60, 880) +
    0.14 * lin(f, 954, 480) +
    0.36 * lin(f, 1440, 475) +
    0.32 * lin(f, 1920, 810) +
    0.12 * lin(f, 2740, 390);
  const phX = mix(x0, x1, clamp(phU));

  // Smooth stage spotlight weights (no sharp switches!).
  const sAllP = ramp(f, 950, 35) * fall(f, 1430, 36);
  const sDyn = ramp(f, 1435, 36) * fall(f, 1915, 36);
  const sSemi = ramp(f, 1920, 36) * fall(f, 2745, 38);
  const sOpd = ramp(f, 2750, 38);
  const introOverview = fall(f, 940, 40) * 0.75;

  const aAllP = env * spot(Math.max(introOverview, sAllP), 0.3);
  const aDyn = env * spot(Math.max(introOverview, sDyn), 0.3);
  const aSemi = env * spot(Math.max(introOverview, sSemi), 0.3);
  const aWS = env * spot(Math.max(introOverview, sOpd * 0.85), 0.3);
  const aOpdRow = env * spot(Math.max(introOverview * 0.65, sOpd), 0.28);

  // Subtle horizontal time axis at top (y = 142) and quiet vertical phase boundary hairlines.
  g.line([x0, 142, x1, 142], P.gloss, 1.4, env * 0.72, true);
  ink(g, 'Iteration Time  t', x1, 114, 21, env * 0.72, P.gloss, 'right');

  for (const bx of [xRep, xDyn, xTrn]) {
    g.line([bx, 142, bx, 756], P.axis, 1.0, env * 0.36, false, false, true);
  }

  // ── UPPER RIBBON: Standard RL Iteration (y = 186..436) ──────────────────
  ink(g, 'Standard RL', 244, 232, 24, env * 0.94, P.white, 'right', 'anchor', 700);
  ink(g, '标准迭代', 244, 266, 20, env * 0.7, P.gloss, 'right');

  ink(g, 'Fast Lane', 244, 376, 22, env * 0.9, P.gold, 'right', 'anchor', 700);
  ink(g, 'MegaEngine', 244, 406, 20, env * 0.7, P.gloss, 'right');

  const r1Y = 190;
  const r1H = 112;
  const r2Y = 336;
  const r2H = 92;

  // Phase 1: All-Prefill (x0..xRep)
  matteBox(g, [x0, r1Y, xRep - x0 - 4, r1H], P.cyan, aAllP, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'All-Prefill', (x0 + xRep) * 0.5, r1Y + 44, 24, aAllP, P.bg, 'center', 'anchor', 700);
  ink(g, 'KV Reprefill', (x0 + xRep) * 0.5, r1Y + 78, 20, aAllP * 0.9, P.bg);

  // Phase 2: Dynamic P/D Hot-Switch (xRep..xDyn) — crisp interleaved matte P / D bands
  const dynSegs: readonly [number, number, string, string][] = [
    [0.0, 0.24, P.green, 'D'],
    [0.24, 0.44, P.cyan, 'P'],
    [0.44, 0.72, P.green, 'D'],
    [0.72, 0.86, P.cyan, 'P'],
    [0.86, 1.0, P.green, 'D'],
  ];
  const dynW = xDyn - xRep - 4;
  for (const [u0, u1, colSeg, tag] of dynSegs) {
    const sx = xRep + dynW * u0;
    const sw = dynW * (u1 - u0);
    matteBox(g, [sx, r1Y, sw, r1H], colSeg, aDyn, {fillA: 0.82, line: P.white, st: 1.2, main: true});
    ink(g, tag, sx + sw * 0.5, r1Y + r1H * 0.52, 22, aDyn, P.bg, 'center', 'anchor', 700);
  }
  ink(g, 'Dynamic P/D Hot-Switch · 动态热切换', (xRep + xDyn) * 0.5, r1Y - 22, 21, aDyn, P.lightCyan);

  // Early straggler routing on Fast MegaEngine lane during second half of Dynamic P/D.
  const earlyX0 = mix(xRep, xDyn, 0.36);
  matteBox(g, [earlyX0, r2Y, xDyn - earlyX0 - 4, r2H], P.gold, Math.max(aDyn * 0.88, aSemi * 0.5), {
    fillA: 0.78,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, 'Early Tail Routing', (earlyX0 + xDyn) * 0.5, r2Y + 48, 21, Math.max(aDyn, aSemi * 0.5), P.bg, 'center', 'anchor', 700);

  // Phase 3: Semi-Async Trainer (xDyn..xTrn) + Parallel Fast MegaEngine Direct KV Migration
  matteBox(g, [xDyn, r1Y, xTrn - xDyn - 4, r1H], P.orange, aSemi, {fillA: 0.86, line: P.white, st: 1.25, main: true});
  ink(g, 'Trainer (Semi-Async)', (xDyn + xTrn) * 0.5, r1Y + 44, 24, aSemi, P.bg, 'center', 'anchor', 700);
  ink(g, 'Gradient Update · 半异步训练', (xDyn + xTrn) * 0.5, r1Y + 78, 20, aSemi * 0.92, P.bg);

  matteBox(g, [xDyn, r2Y, xTrn - xDyn - 4, r2H], P.gold, aSemi, {fillA: 0.86, line: P.white, st: 1.35, main: true});
  ink(g, 'Direct KV Migration · 零重填直迁', (xDyn + xTrn) * 0.5, r2Y + 34, 22, aSemi, P.bg, 'center', 'anchor', 700);
  ink(g, 'Zero Reprefill Straggler Finish', (xDyn + xTrn) * 0.5, r2Y + 66, 20, aSemi * 0.9, P.bg);

  // Crisp curving KV transfer arrow from Dynamic P/D into Fast MegaEngine.
  const kvMigrateOn = ramp(f, 2220, 44);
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

  // Crisp LaTeX segment tag floating cleanly below Fast MegaEngine (write 2515..2565, done long before stableFrame=2721!).
  const tagWrite = ramp(f, 2515, 50);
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
  matteBox(g, [xTrn, r1Y, x1 - xTrn, r1H], P.purple, aWS, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'WS', (xTrn + x1) * 0.5, r1Y + 46, 25, aWS, P.white, 'center', 'anchor', 700);
  ink(g, '权重同步', (xTrn + x1) * 0.5, r1Y + 80, 20, aWS * 0.9, P.white);

  // ── LOWER RIBBON: OPD Parallel Overlay (y = 582..736) ───────────────────
  // Subtle horizontal separator hairline between Standard RL and OPD overlay.
  g.line([x0, 536, x1, 536], P.axis, 1.0, env * 0.32);

  ink(g, 'OPD Overlay', 244, 636, 24, aOpdRow, P.magenta, 'right', 'anchor', 700);
  ink(g, '多师蒸馏叠加', 244, 672, 20, aOpdRow * 0.78, P.gloss, 'right');

  const r3Y = 586;
  const r3H = 114;
  const opdStart = mix(xRep, xDyn, 0.16);

  // OPD Parallel Expert Scoring (running concurrently with Dynamic P/D)
  matteBox(g, [opdStart, r3Y, xDyn - opdStart - 4, r3H], P.magenta, aOpdRow, {
    fillA: 0.82,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'OPD Expert Scoring (Parallel)', (opdStart + xDyn) * 0.5, r3Y + 44, 23, aOpdRow, P.white, 'center', 'anchor', 700);
  ink(g, '并行专家打分', (opdStart + xDyn) * 0.5, r3Y + 80, 20, aOpdRow * 0.9, P.white);

  // OPD Residual Straggler Decoding during Trainer phase
  matteBox(g, [xDyn, r3Y, xTrn - xDyn - 4, r3H], P.pink, aOpdRow, {
    fillA: 0.82,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'Residual Straggler Fast Lane', (xDyn + xTrn) * 0.5, r3Y + 44, 23, aOpdRow, P.bg, 'center', 'anchor', 700);
  ink(g, '专家节点兼任残余拖尾解码', (xDyn + xTrn) * 0.5, r3Y + 80, 20, aOpdRow * 0.9, P.bg);

  // Quiet OPD sync cap
  matteBox(g, [xTrn, r3Y, x1 - xTrn, r3H], P.purple, aOpdRow * 0.72, {
    fillA: 0.6,
    line: P.white,
    st: 1.1,
    main: true,
  });
  ink(g, 'Sync', (xTrn + x1) * 0.5, r3Y + 58, 22, aOpdRow * 0.85, P.white);

  // ── Crisp Sweeping Vertical Playhead ────────────────────────────────────
  g.line([phX, 134, phX, 742], P.white, 2.0, env * 0.92, false, false);
  // Crisp matte diamond marker at top of playhead.
  g.poly(
    [
      [phX, 126],
      [phX + 8, 136],
      [phX, 146],
      [phX - 8, 136],
    ],
    {fill: P.gold, line: P.white, st: 1.0, a: env, fillAlpha: 1, main: false},
  );
  // Tiny utilization pie gauge sliding quietly at the bottom of the playhead.
  pieGauge(g, phX, 766, 14, clamp(phU), P.cyan, env * 0.88);
};
