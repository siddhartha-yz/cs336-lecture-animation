// Forge Post-Training Infra (Part 1) · Scenes 4–8:
// 4. open_vs_closed_world_scheduling_question (question + 180f hold, y=755..890 strictly clear!)
// 5. predictive_rollout_scheduling_fig22_reveal
// 6. inplace_pd_hot_switch_5_10s
// 7. windowed_fifo_straggler_dilemma
// 8. fast_lane_semi_async_megaengine
// Pure 3Blue1Brown matte vector aesthetic on #000000: zero glow, zero headers, zero glass walls.
import {
  P,
  axesGrid,
  blendBox,
  braceH,
  check,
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
  pulse,
  ramp,
  spot,
  surround,
  tex,
  trace,
  type Draw,
  type XY,
} from './kit';

// ── Scene 4 · open_vs_closed_world_scheduling_question (1984f + 180f hold, stable=[941, 1687]) ──
// CRITICAL: NO b.exit() (stays crisp through 180f hold!), keep (960, 831/843) & y=745..890 COMPLETELY CLEAR!
export const openVsClosedQuestion: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beat-locked spotlight dimming (modeled on p2_05.png side-by-side layout on pure black!):
  // Open-world serving: @378..942
  // RL rollout cluster: @1008..1542
  // Final question (both active): @1580..1984
  const openSpot = ramp(f, 360, 36) * fall(f, 990, 38);
  const rlSpot = ramp(f, 995, 36) * fall(f, 1560, 38);
  const bothOn = Math.max(fall(f, 355, 36) * 0.72, ramp(f, 1565, 38));

  const aOpen = env * spot(Math.max(bothOn, openSpot), 0.28);
  const aRL = env * spot(Math.max(bothOn, rlSpot), 0.28);
  const lagOn = ramp(f, 680, 44);
  const rlLagOn = ramp(f, 1120, 44);
  const qOn = ramp(f, 1590, 38);

  const gY0 = 590;
  const gH = 345;
  const gW = 720;

  // ── LEFT PLOT: Open-World LLM Serving (x = 140..860) ────────────────────
  const lx0 = 140;
  const lCx = lx0 + gW * 0.5;
  ink(g, 'Open-World Serving', lCx, 138, 30, aOpen, P.white, 'center', 'anchor', 700);
  ink(g, '开放世界随机请求 · Unpredictable Arrivals', lCx, 178, 20, aOpen * 0.85, P.coral);

  axesGrid(g, lx0, gY0, gW, gH, 4, aOpen);
  ink(g, 'Load', lx0 + 12, gY0 - gH - 18, 20, aOpen * 0.75, P.gloss, 'left');

  // Chaotic irregular external user arrivals + lagging reactive curve.
  const openWave = (u: number) =>
    0.18 +
    0.44 * Math.exp(-Math.pow((u - 0.17) / 0.055, 2)) +
    0.72 * Math.exp(-Math.pow((u - 0.44) / 0.068, 2)) +
    0.34 * Math.exp(-Math.pow((u - 0.67) / 0.045, 2)) +
    0.66 * Math.exp(-Math.pow((u - 0.86) / 0.062, 2));
  const openReact = (u: number) => openWave(Math.max(0, u - 0.13));

  const nPts = 64;
  const openPts: XY[] = Array.from({length: nPts + 1}, (_, i) => {
    const u = i / nPts;
    return [lx0 + gW * u, gY0 - gH * openWave(u)];
  });
  const openReactPts: XY[] = Array.from({length: nPts + 1}, (_, i) => {
    const u = i / nPts;
    return [lx0 + gW * u, gY0 - gH * openReact(u)];
  });

  // Subtle matte fill under demand + lag starvation band.
  g.poly([[lx0, gY0], ...openPts, [lx0 + gW, gY0]], {
    fill: P.coral,
    a: aOpen * 0.16,
    fillAlpha: 1,
    st: 0,
    main: false,
  });
  if (lagOn > 0.01) {
    g.poly([...openPts, ...[...openReactPts].reverse()], {
      fill: P.orange,
      a: aOpen * lagOn * 0.2,
      fillAlpha: 1,
      st: 0,
      main: false,
    });
  }
  g.path(trace(openPts, Math.max(0.35, ramp(f, 400, 60))), P.coral, 3.0, aOpen, true);
  if (lagOn > 0.01) {
    g.path(trace(openReactPts, lagOn), P.orange, 2.4, aOpen * lagOn * 0.92, false, true);
  }
  ink(g, 'Random Traffic', lx0 + gW * 0.44, gY0 - gH * 0.94, 20, aOpen * 0.9, P.coral);
  ink(g, 'Reactive Lag', lx0 + gW * 0.72, gY0 - gH * 0.56, 20, aOpen * lagOn * 0.9, P.orange);

  // Quiet bottom cue beneath left axis (well above y=745!).
  ink(g, 'Trailing Queue Metrics Only', lCx, 628, 20, aOpen * 0.74, P.gloss);

  // ── RIGHT PLOT: RL Rollout Cluster (x = 1060..1780) ─────────────────────
  const rx0 = 1060;
  const rCx = rx0 + gW * 0.5;
  ink(g, 'RL Rollout Cluster', rCx, 138, 30, aRL, P.white, 'center', 'anchor', 700);
  ink(g, '工具返回波峰 · Bursty Tool-Return Waves', rCx, 178, 20, aRL * 0.85, P.cyan);

  axesGrid(g, rx0, gY0, gW, gH, 4, aRL);
  ink(g, 'Prefill Load', rx0 + 12, gY0 - gH - 18, 20, aRL * 0.75, P.gloss, 'left');

  const rlWave = (u: number) =>
    0.16 +
    0.72 * Math.exp(-Math.pow((u - 0.27) / 0.075, 2)) +
    0.78 * Math.exp(-Math.pow((u - 0.72) / 0.082, 2));
  const rlReact = (u: number) => rlWave(Math.max(0, u - 0.14));

  const rlPts: XY[] = Array.from({length: nPts + 1}, (_, i) => {
    const u = i / nPts;
    return [rx0 + gW * u, gY0 - gH * rlWave(u)];
  });
  const rlReactPts: XY[] = Array.from({length: nPts + 1}, (_, i) => {
    const u = i / nPts;
    return [rx0 + gW * u, gY0 - gH * rlReact(u)];
  });

  g.poly([[rx0, gY0], ...rlPts, [rx0 + gW, gY0]], {
    fill: P.cyan,
    a: aRL * 0.18,
    fillAlpha: 1,
    st: 0,
    main: false,
  });
  if (rlLagOn > 0.01) {
    g.poly([...rlPts, ...[...rlReactPts].reverse()], {
      fill: P.coral,
      a: aRL * rlLagOn * 0.24,
      fillAlpha: 1,
      st: 0,
      main: false,
    });
  }
  g.path(trace(rlPts, Math.max(0.35, ramp(f, 1020, 60))), P.cyan, 3.0, aRL, true);
  if (rlLagOn > 0.01) {
    g.path(trace(rlReactPts, rlLagOn), P.orange, 2.4, aRL * rlLagOn * 0.92, false, true);
  }
  ink(g, 'Tool-Return Wave', rx0 + gW * 0.27, gY0 - gH * 0.94, 20, aRL * 0.95, P.cyan);
  ink(g, 'Starved While Switching', rx0 + gW * 0.72, gY0 - gH * 0.96, 20, aRL * rlLagOn * 0.95, P.coral);

  // Subtle internal sandbox ticks beneath the right axis hinting at hidden structure!
  for (let i = 0; i < 12; i++) {
    const tx = rx0 + 48 + i * 56;
    const hTick = 12 + 10 * pulse(f, 88, i * 0.16);
    matteBox(g, [tx, 606, 24, hTick * 0.65], P.cyan, aRL * 0.55, {fillA: 0.78, line: P.white, st: 0.9, main: false});
  }
  ink(g, 'Reactive Always Chases Behind', rCx, 636, 20, aRL * 0.78, P.orange);

  // ── Centered Gold Question floating cleanly at y = 700 (leaving y=745..890 & (960,831/843) 100% open!) ──
  ink(
    g,
    'What structural property lets Forge predict waves before they arrive?',
    960,
    702,
    27,
    env * qOn,
    P.gold,
    'center',
    'question',
    700,
  );
};

// ── Scene 5 · predictive_rollout_scheduling_fig22_reveal (2159f, stable=[1021, 1835]) ──
export const predictiveSchedulingFig22: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  cite(g, 'Fig 22', env);

  // Beats:
  // Closed globally controlled system: @192..570
  // Global Session Table + Unified Trajectory Predictor + every 5s: @780..1386
  // Lookahead cost model + proactive switching + queue-absorb + Top-K fast lane: @1452..2100
  const stage1 = ramp(f, 180, 36) * fall(f, 760, 36);
  const stage2 = ramp(f, 760, 36) * fall(f, 1435, 36);
  const stage3 = ramp(f, 1435, 36);

  const aLeft = env * spot(Math.max(stage1, stage2 * 0.92, stage3 * 0.72), 0.32);
  const aMid = env * spot(Math.max(stage2, stage3 * 0.85), 0.28);
  const aRight = env * spot(Math.max(stage3, stage1 * 0.45), 0.28);

  // ── TOP HERO EQUATION floating cleanly on pure #000000 (NO header bar!) ──
  const eqWrite = ramp(f, 1445, 50); // writes 1445..1495: 0 at stable=1021, 1 at stable=1835!
  const introTitleA = env * fall(f, 1420, 34);
  if (introTitleA > 0.01) {
    ink(g, 'Closed-World Determinism · 封闭系统全局可观测', 960, 108, 32, introTitleA, P.white, 'center', 'anchor', 700);
    ink(g, 'Bounded Concurrency  ·  Tracked Turns & Tools  ·  Deterministic Arrivals', 960, 148, 21, introTitleA * 0.78, P.lightCyan);
  }
  if (eqWrite > 0.004) {
    tex(
      g,
      `\\min_{\\pi} \\sum_{t} \\left(${col(P.coral, 'C_{\\text{queue}}(t)')} + ${col(P.gold, 'C_{\\text{switch}}(t)')}\\right)`,
      960,
      116,
      42,
      {a: env, write: eqWrite},
    );
    // Subtle Manim SurroundingRectangle on the lookahead formula once written.
    const rectA = ramp(f, 1520, 36);
    surround(g, [618, 72, 684, 88], P.gold, env * rectA * 0.55, 1.4, false);
  }

  // ── LEFT: Live Compact Session Countdown Bars (AFlow Global Session Table, x=115..555) ──
  const sx0 = 125;
  const sw = 420;
  ink(g, 'Global Session Table', sx0 + sw * 0.5, 240, 24, aLeft, P.white, 'center', 'anchor', 700);
  ink(g, 'Active Tool Countdowns', sx0 + sw * 0.5, 274, 20, aLeft * 0.78, P.lightCyan);

  const sessions: readonly [string, number, number, string][] = [
    ['S-01', 0.84, 0.24, P.cyan],
    ['S-02', 0.62, 0.42, P.cyan],
    ['S-03', 0.94, 0.14, P.gold], // predicted Top-K long tail!
    ['S-04', 0.45, 0.64, P.green],
    ['S-05', 0.78, 0.31, P.cyan],
    ['S-06', 0.34, 0.76, P.green],
  ];
  sessions.forEach(([id, baseFrac, speed, colBar], idx) => {
    const ry = 312 + idx * 54;
    // Live shrinking countdown bar (smooth continuous float!).
    const rem = 0.18 + 0.82 * (1 - cycle(f, 240 / speed, baseFrac));
    mono(g, id, sx0 + 48, ry + 16, 20, aLeft * 0.85, P.gloss, 'right');
    // Subtle track hairline
    g.line([sx0 + 62, ry + 32, sx0 + sw, ry + 32], P.axis, 1.0, aLeft * 0.4);
    matteBox(g, [sx0 + 62, ry, (sw - 62) * rem, 30], colBar, aLeft, {
      fillA: 0.84,
      line: P.white,
      st: 1.15,
      main: true,
    });
  });

  // Crisp "Every 5 s" telemetry tick badge (floating text + moving dot, NO box pill!).
  const pulse5s = cycle(f, 90, 0);
  const arrowL2M: XY[] = [
    [sx0 + sw + 14, 465],
    [658, 465],
  ];
  g.line([arrowL2M[0][0], arrowL2M[0][1], arrowL2M[1][0], arrowL2M[1][1]], P.cyan, 2.0, aMid, true);
  matteDot(g, arrowL2M, pulse5s, P.gold, aMid, 5.2);
  ink(g, 'Every 5 s', 600, 434, 21, aMid, P.gold, 'center', 'anchor', 700);

  // ── CENTER: Unified Trajectory Predictor (x = 665..1075) ────────────────
  const mx = 665;
  const mw = 400;
  matteBox(g, [mx, 326, mw, 276], P.blue, aMid, {fillA: 0.24, line: P.cyan, st: 1.8, main: true});
  ink(g, 'Unified Trajectory', mx + mw * 0.5, 368, 24, aMid, P.white, 'center', 'anchor', 700);
  ink(g, 'Predictor', mx + mw * 0.5, 400, 24, aMid, P.cyan, 'center', 'anchor', 700);

  // 4 predicted structural quantities lighting up cleanly with narration (@1020..1266).
  const preds: readonly [string, number, string][] = [
    ['Remaining Tool Time', 1015, P.lightCyan],
    ['Tool-Output Tokens', 1074, P.cyan],
    ['Remaining Turns', 1152, P.green],
    ['Generation Length', 1218, P.gold],
  ];
  preds.forEach(([lbl, beatF, colP], idx) => {
    const py = 446 + idx * 36;
    const on = ramp(f, beatF, 30);
    g.dot(mx + 38, py, 5.5, colP, aMid * mix(0.35, 1, on));
    ink(g, lbl, mx + 58, py + 1, 21, aMid * mix(0.42, 1, on), P.white, 'left');
  });

  // Predictor -> Lookahead Scheduler arrow
  const arrowM2R: XY[] = [
    [mx + mw + 10, 465],
    [1180, 465],
  ];
  g.line([arrowM2R[0][0], arrowM2R[0][1], arrowM2R[1][0], arrowM2R[1][1]], P.gold, 2.0, aRight, true);
  matteDot(g, arrowM2R, cycle(f, 90, 0.5), P.cyan, aRight, 5.2);

  // ── RIGHT: Proactive Lookahead Wave + Pre-Switched P/D Node Strip (x=1195..1805) ──
  const rx0 = 1195;
  const rw = 605;
  const ry0 = 540;
  const rh = 285;
  axesGrid(g, rx0, ry0, rw, rh, 4, aRight);
  ink(g, 'Proactive Lookahead Wave · 前瞻波形', rx0 + rw * 0.5, 232, 23, aRight, P.white, 'center', 'anchor', 700);

  const nW = 60;
  // Sustained wave + brief spike that is queue-absorbed!
  const predWave = (u: number) =>
    0.18 +
    0.42 * Math.exp(-Math.pow((u - 0.24) / 0.032, 2)) + // brief spike (queue-absorbed!)
    0.68 * Math.exp(-Math.pow((u - 0.68) / 0.11, 2)); // sustained wave (proactively pre-switched!)
  // Proactive capacity steps up AHEAD of the sustained wave (lead time ~0.12) and ignores the brief spike!
  const proCap = (u: number) => 0.28 + 0.56 * ramp(u, 0.46, 0.08) * fall(u, 0.86, 0.08);

  const predPts: XY[] = Array.from({length: nW + 1}, (_, i) => {
    const u = i / nW;
    return [rx0 + rw * u, ry0 - rh * predWave(u)];
  });
  const proCapPts: XY[] = Array.from({length: nW + 1}, (_, i) => {
    const u = i / nW;
    return [rx0 + rw * u, ry0 - rh * proCap(u)];
  });

  g.poly([[rx0, ry0], ...predPts, [rx0 + rw, ry0]], {
    fill: P.cyan,
    a: aRight * 0.18,
    fillAlpha: 1,
    st: 0,
    main: false,
  });
  g.path(predPts, P.cyan, 2.8, aRight, true);
  g.path(trace(proCapPts, Math.max(0.25, ramp(f, 1620, 60))), P.green, 3.0, aRight, true);

  // Brief spike callout (@1812) & Lead-time proactive flip callout (@1668)
  const briefOn = ramp(f, 1805, 34);
  const proOn = ramp(f, 1660, 34);
  const tailOn = ramp(f, 1930, 34);
  ink(g, 'Queue-Absorbed', rx0 + rw * 0.24, ry0 - rh * 0.68, 20, aRight * briefOn, P.coral);
  ink(g, 'Switch Ahead', rx0 + rw * 0.64, ry0 - rh * 0.94, 21, aRight * proOn, P.green, 'center', 'anchor', 700);

  // Proactive P/D Node Strip below wave (y = 635..710): nodes smoothly cross-fade Decode -> Prefill BEFORE wave hits!
  const flipU = ramp(f, 1680, 70);
  const tileW = 54;
  const tileGap = 10;
  for (let i = 0; i < 9; i++) {
    const tx = rx0 + 18 + i * (tileW + tileGap);
    const ty = 635;
    if (i >= 7) {
      // Top-K long tails routed early to Fast MegaEngine!
      matteBox(g, [tx, ty, tileW, 56], P.gold, aRight * mix(0.45, 1, tailOn), {
        fillA: 0.86,
        line: P.white,
        st: 1.25,
        main: true,
      });
      ink(g, 'F', tx + tileW * 0.5, ty + 29, 22, aRight * mix(0.45, 1, tailOn), P.bg, 'center', 'anchor', 700);
    } else if (i >= 3) {
      // Proactively flipping from Decode (green) -> Prefill (cyan) smoothly!
      blendBox(g, [tx, ty, tileW, 56], P.green, P.cyan, flipU, aRight, {
        fillA: 0.84,
        line: P.white,
        st: 1.25,
        main: true,
      });
      ink(g, 'D', tx + tileW * 0.5, ty + 29, 22, aRight * (1 - flipU), P.bg, 'center', 'anchor', 700);
      ink(g, 'P', tx + tileW * 0.5, ty + 29, 22, aRight * flipU, P.bg, 'center', 'anchor', 700);
    } else {
      matteBox(g, [tx, ty, tileW, 56], P.cyan, aRight, {fillA: 0.84, line: P.white, st: 1.25, main: true});
      ink(g, 'P', tx + tileW * 0.5, ty + 29, 22, aRight, P.bg, 'center', 'anchor', 700);
    }
  }
  braceH(g, rx0 + 18 + 7 * (tileW + tileGap), rx0 + 18 + 9 * (tileW + tileGap) - tileGap, 702, 1, P.gold, aRight * tailOn, 10);
  ink(g, 'Top-K Fast', rx0 + 18 + 8 * (tileW + tileGap) - 5, 738, 20, aRight * tailOn, P.gold);
  ink(g, 'Proactive P/D Flip', rx0 + 210, 732, 20, aRight * mix(0.5, 1, flipU), P.lightCyan);
};

// ── Scene 6 · inplace_pd_hot_switch_5_10s (2291f, stable=[1063, 1947]) ──────
export const inplaceHotSwitch: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beats:
  // 5–10 s in-place hot-switch: @366..540
  // Pre-capturing runtime states & execution graphs in reserved virtual address space: @600..882
  // Mapping physical accelerator memory on demand: @936..1050
  // Interrupted requests resume with prefixes intact: @1332..1506
  // +51% vs Fixed P/D: @1746..2015; +13% vs Reactive: @2052..2238
  const barPhase = ramp(f, 1610, 42);
  const aLeft = env * spot(fall(f, 1610, 42), 0.38);
  const aRight = env * spot(barPhase, 0.34);

  // ── LEFT APPARATUS: Virtual-to-Physical Memory Remap (x = 120..1010) ────
  const vx0 = 130;
  const vW = 860;
  const vCx = vx0 + vW * 0.5;
  ink(g, 'In-Place P/D Hot-Switch · 原地热切换', vCx, 114, 28, aLeft, P.white, 'center', 'anchor', 700);

  // Top: Two thin dashed virtual address lanes (Pre-Captured Execution Graphs)
  const vY = 205;
  const vLaneW = 390;
  const vLaneH = 104;
  const pVirtX = vx0;
  const dVirtX = vx0 + vW - vLaneW;
  const remapU = ramp(f, 920, 95); // smooth remap Prefill -> Decode!

  surround(g, [pVirtX, vY, vLaneW, vLaneH], P.cyan, aLeft * mix(1, 0.38, remapU), 1.8, true, true);
  ink(g, 'Prefill Virtual Graph', pVirtX + vLaneW * 0.5, vY + 38, 22, aLeft * mix(1, 0.45, remapU), P.cyan, 'center', 'anchor', 700);
  ink(g, 'Pre-Captured · 虚拟地址段', pVirtX + vLaneW * 0.5, vY + 72, 20, aLeft * mix(0.82, 0.38, remapU), P.gloss);

  surround(g, [dVirtX, vY, vLaneW, vLaneH], P.green, aLeft * mix(0.42, 1, remapU), 1.8, true, true);
  ink(g, 'Decode Virtual Graph', dVirtX + vLaneW * 0.5, vY + 38, 22, aLeft * mix(0.45, 1, remapU), P.green, 'center', 'anchor', 700);
  ink(g, 'Pre-Captured · 虚拟地址段', dVirtX + vLaneW * 0.5, vY + 72, 20, aLeft * mix(0.38, 0.85, remapU), P.gloss);

  // Center floating latency readout: 5–10 s
  const timerOn = ramp(f, 355, 36);
  ink(g, '5–10 s', vCx, 405, 42, aLeft * mix(0.45, 1, timerOn), P.gold, 'center', 'anchor', 700);
  ink(g, 'Weight Resharding Only', vCx, 446, 20, aLeft * ramp(f, 1150, 36), P.gloss);

  // Bottom: Physical HBM Slabs (y = 530..646)
  // Left half: 4 Intact Green KV Prefix Slabs (NEVER dropped!)
  // Right half: Active Compute Physical Memory smoothly remapped from Prefill -> Decode!
  const hbmY = 532;
  const hbmH = 112;
  const kvW = 92;
  const kvGap = 12;
  const kvIntactOn = ramp(f, 1320, 38);

  for (let i = 0; i < 4; i++) {
    const kx = vx0 + i * (kvW + kvGap);
    matteBox(g, [kx, hbmY, kvW, hbmH], P.green, aLeft, {fillA: 0.82, line: P.white, st: 1.25, main: true});
    ink(g, `KV`, kx + kvW * 0.5, hbmY + 42, 21, aLeft, P.bg, 'center', 'anchor', 700);
    check(g, kx + kvW * 0.5, hbmY + 78, 20, P.bg, aLeft * mix(0.5, 1, kvIntactOn));
  }
  braceH(g, vx0, vx0 + 4 * kvW + 3 * kvGap, hbmY + hbmH + 14, 1, P.green, aLeft * mix(0.6, 1, kvIntactOn), 12);
  ink(g, 'KV Prefixes Intact · 前缀零丢失', vx0 + 2 * kvW + 1.5 * kvGap, hbmY + hbmH + 54, 21, aLeft * mix(0.65, 1, kvIntactOn), P.green);

  // Active compute HBM slab (right half of physical HBM)
  const compX = vx0 + 4 * (kvW + kvGap) + 28;
  const compW = vx0 + vW - compX;
  blendBox(g, [compX, hbmY, compW, hbmH], P.cyan, P.green, remapU, aLeft, {
    fillA: 0.84,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'Physical HBM Slab', compX + compW * 0.5, hbmY + 42, 22, aLeft, P.bg, 'center', 'anchor', 700);
  ink(g, 'Mapped: Prefill', compX + compW * 0.5, hbmY + 78, 20, aLeft * (1 - remapU), P.bg);
  ink(g, 'Mapped: Decode', compX + compW * 0.5, hbmY + 78, 20, aLeft * remapU, P.bg);

  // Smoothly swinging virtual-to-physical mapping bezier lines (Prefill -> Decode)!
  const mapTopX = mix(pVirtX + vLaneW * 0.55, dVirtX + vLaneW * 0.5, remapU);
  for (let k = -1; k <= 1; k++) {
    const p0: XY = [mapTopX + k * 52, vY + vLaneH];
    const p1: XY = [compX + compW * 0.5 + k * 64, hbmY];
    const ym = (p0[1] + p1[1]) * 0.5;
    if (1 - remapU > 0.01) {
      g.bezier(p0, [p0[0], ym], [p1[0], ym], p1, P.cyan, {st: 2.0, a: aLeft * (1 - remapU), arrow: true});
    }
    if (remapU > 0.01) {
      g.bezier(p0, [p0[0], ym], [p1[0], ym], p1, P.green, {st: 2.0, a: aLeft * remapU, arrow: true});
    }
  }

  // ── RIGHT APPARATUS: 3 Crisp Matte Throughput Bars (x = 1150..1800) ─────
  const bx0 = 1150;
  const bW = 640;
  const bY0 = 660;
  const bH = 440;
  const bCx = bx0 + bW * 0.5;

  ink(g, 'Effective Rollout Throughput', bCx, 114, 28, aRight, P.white, 'center', 'anchor', 700);
  ink(g, '端到端有效采样吞吐', bCx, 152, 20, aRight * 0.78, P.gloss);

  axesGrid(g, bx0, bY0, bW, bH, 4, aRight);

  const growBars = Math.max(0.18, ramp(f, 1630, 68));
  const plus51On = ramp(f, 1745, 38);
  const plus13On = ramp(f, 2045, 38);

  // Normalized heights: Fixed = 1.00 (250px), Reactive = 1.336 (334px), Predictive = 1.51 (378px)
  const bars: readonly [string, number, string, string, number][] = [
    ['Fixed', 250, '1.00×', P.axis, aRight * mix(0.85, 0.48, plus51On)],
    ['Reactive', 334, '1.34×', P.orange, aRight * mix(0.85, 0.72, plus13On)],
    ['Predictive', 378, '1.51×', P.green, aRight],
  ];
  const barW = 132;
  const barGap = 62;
  const startX = bx0 + 58;

  bars.forEach(([lbl, fullH, val, colBar, ba], idx) => {
    const x = startX + idx * (barW + barGap);
    const h = fullH * growBars;
    matteBox(g, [x, bY0 - h, barW, h], colBar, ba, {fillA: 0.84, line: P.white, st: 1.3, main: true});
    ink(g, lbl, x + barW * 0.5, bY0 + 34, 22, ba, P.white, 'center', 'anchor', 700);
    mono(g, val, x + barW * 0.5, bY0 - h - 22, 22, ba * growBars, idx === 2 ? P.gold : P.gloss);
  });

  // Crisp 3B1B delta callouts: +51% vs Fixed, +13% vs Reactive
  const xFix = startX + barW * 0.5;
  const xRea = startX + (barW + barGap) + barW * 0.5;
  const xPre = startX + 2 * (barW + barGap) + barW * 0.5;
  const yFix = bY0 - 250 * growBars;
  const yRea = bY0 - 334 * growBars;
  const yPre = bY0 - 378 * growBars;

  if (plus51On > 0.01) {
    g.line([xFix, yFix, xPre - barW * 0.5 - 6, yFix], P.gold, 1.3, aRight * plus51On * 0.65, false, false, true);
    g.bezier([xFix, yFix - 42], [xFix + 70, yPre - 70], [xPre - 80, yPre - 70], [xPre - 16, yPre - 42], P.gold, {
      st: 2.0,
      a: aRight * plus51On,
      t: plus51On,
      arrow: true,
    });
    ink(g, '+51%', (xFix + xPre) * 0.5 - 30, yPre - 82, 32, aRight * plus51On, P.gold, 'center', 'anchor', 700);
  }
  if (plus13On > 0.01) {
    g.line([xRea + barW * 0.5, yRea, xPre - barW * 0.5, yRea], P.cyan, 1.3, aRight * plus13On * 0.7, false, false, true);
    ink(g, '+13%', xPre + 46, (yRea + yPre) * 0.5 - 4, 28, aRight * plus13On, P.cyan, 'left', 'anchor', 700);
  }
};

// ── Scene 7 · windowed_fifo_straggler_dilemma (1998f, stable=[931, 1698]) ──
export const windowedFifoDilemma: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beats:
  // Windowed FIFO queue: @408..480
  // Short & medium finish quickly: @498..672
  // Massive multi-turn straggler hanging open at head: @714..906
  // Option A (Wait -> GPUs idle + admission starved): @930..1428
  // Option B (Pure Async -> staleness skyrockets): @1452..1932
  const waitOn = ramp(f, 940, 36);
  const asyncOn = ramp(f, 1460, 36);
  const waitSpot = waitOn * fall(f, 1450, 36);
  const asyncSpot = asyncOn;

  const aQueue = env;
  const aWait = env * mix(0.24, spot(waitSpot, 0.34), ramp(f, 935, 34));
  const aAsync = env * mix(0.24, spot(asyncSpot, 0.34), ramp(f, 1455, 34));

  // ── LEFT/CENTER HERO: Animated Windowed FIFO Queue (12 bars, x = 230..1180) ──
  const qx0 = 240;
  const qW = 920;
  const qy0 = 152;
  const barH = 34;
  const rowStep = 48;
  const nRows = 12;

  ink(g, 'Windowed FIFO Rollout Queue · 窗口队列', qx0 + qW * 0.5, 108, 28, aQueue, P.white, 'center', 'anchor', 700);

  // Thin 1.5px Manim SurroundingRectangle framing the active FIFO window.
  surround(g, [qx0 - 12, qy0 - 12, qW + 24, nRows * rowStep + 14], P.gold, aQueue * 0.72, 1.5, true);

  // Crisp FIFO Head Gate vertical wall on left edge.
  g.line([qx0 - 12, qy0 - 20, qx0 - 12, qy0 + nRows * rowStep + 8], P.coral, 2.8, aQueue * ramp(f, 700, 36), false, false);
  ink(g, 'Head Gate', qx0 - 12, qy0 + nRows * rowStep + 36, 20, aQueue * 0.88, P.coral);

  // Waiting new prompts stalled outside the left gate (gently nudging against the locked gate!).
  const nudge = 7 * Math.sin(f / 18) * waitOn;
  for (let i = 0; i < 4; i++) {
    const py = qy0 + 18 + i * 74;
    matteBox(g, [108 + nudge, py, 94, 42], P.purple, aQueue * mix(0.45, 0.92, waitOn), {
      fillA: 0.72,
      line: P.white,
      st: 1.15,
      main: false,
    });
  }
  ink(g, 'New Prompts', 154, qy0 + 332, 20, aQueue * mix(0.5, 0.95, waitOn), P.purple);
  ink(g, 'Starved', 154, qy0 + 362, 20, aQueue * waitOn, P.orange);

  // 12 horizontal trajectory bars: row 0 = deep-coral Head Straggler; rows 1..11 finish green!
  const lengths = [1.0, 0.42, 0.56, 0.35, 0.64, 0.48, 0.38, 0.58, 0.44, 0.52, 0.36, 0.49];
  for (let r = 0; r < nRows; r++) {
    const ry = qy0 + r * rowStep;
    const targetW = qW * lengths[r];
    if (r === 0) {
      // Head straggler crawling painfully slowly from 22% -> 52%!
      const crawl = 0.22 + 0.3 * lin(f, 180, 1780);
      // Unfinished outline
      g.rect([qx0, ry, targetW, barH], P.coral, 1.4, aQueue * 0.72, true, true);
      matteBox(g, [qx0, ry, targetW * crawl, barH], P.coral, aQueue, {
        fillA: 0.88,
        line: P.white,
        st: 1.35,
        main: true,
      });
      ink(g, 'Head Straggler · 队首超长尾', qx0 + targetW * crawl + 16, ry + 18, 20, aQueue, P.coral, 'left', 'anchor', 700);
    } else {
      // Short/medium trajectories race smoothly to completion (@480..720) and cross-fade cyan -> green!
      const prog = ramp(f, 340 + r * 26, 120);
      const doneBlend = ramp(f, 470 + r * 26, 38);
      const curW = Math.max(24, targetW * mix(0.18, 1, prog));
      blendBox(g, [qx0, ry, curW, barH], P.cyan, P.green, doneBlend, aQueue * mix(0.92, 0.65, ramp(f, 820, 40)), {
        fillA: 0.8,
        line: P.white,
        st: 1.15,
        main: true,
      });
      if (doneBlend > 0.02) {
        check(g, qx0 + curW + 22, ry + 17, 16, P.green, aQueue * doneBlend);
      }
    }
  }

  // ── RIGHT SIDE: Two Floating Tension Poles (NO outer glass cards!) ──────
  const rx = 1280;
  const rW = 500;
  const rCx = rx + rW * 0.5;

  // Clean branching arrows from blocked FIFO window to both dilemma horns.
  g.bezier([qx0 + qW + 14, 330], [1225, 330], [1225, 255], [rx - 10, 255], P.orange, {
    st: 2.0,
    a: aWait,
    arrow: true,
  });
  g.bezier([qx0 + qW + 14, 520], [1225, 520], [1225, 585], [rx - 10, 585], P.coral, {
    st: 2.0,
    a: aAsync,
    arrow: true,
  });

  // Upper Pole: Option A — Wait for Straggler -> Idle Trainer GPUs
  ink(g, 'Wait for Straggler · 强等拖尾', rCx, 185, 24, aWait, P.orange, 'center', 'anchor', 700);
  const idleFade = ramp(f, 1140, 48);
  for (let row = 0; row < 2; row++) {
    for (let colI = 0; colI < 6; colI++) {
      const gx = rx + 36 + colI * 72;
      const gy = 224 + row * 56;
      blendBox(g, [gx, gy, 58, 42], P.green, P.axis, idleFade, aWait, {
        fillA: mix(0.82, 0.28, idleFade),
        line: P.white,
        st: 1.1,
        main: true,
      });
    }
  }
  ink(g, 'Trainer GPUs Sit Idle', rCx, 362, 22, aWait * mix(0.5, 1, idleFade), P.orange);

  // Subtle horizontal divider hairline between the two tension horns.
  g.line([rx + 40, 422, rx + rW - 40, 422], P.axis, 1.0, env * 0.35);

  // Lower Pole: Option B — Pure Async Drift -> Skyrocketing Staleness
  ink(g, 'Drift Async · 纯异步漂移', rCx, 478, 24, aAsync, P.coral, 'center', 'anchor', 700);
  tex(g, `${col(P.cyan, 'v_t')} \\to ${col(P.orange, 'v_{t+2}')} \\to ${col(P.coral, 'v_{t+k}')}`, rCx, 536, 30, {
    a: aAsync,
    write: 1,
  });

  // Rising staleness bar (smooth float growth!).
  const staleGrow = Math.max(0.18, ramp(f, 1620, 72));
  const stBarW = 420;
  g.line([rx + 40, 646, rx + 40 + stBarW, 646], P.axis, 1.2, aAsync * 0.6);
  matteBox(g, [rx + 40, 594, stBarW * staleGrow, 42], P.coral, aAsync, {
    fillA: 0.86,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'Off-Policy Staleness', rCx, 682, 22, aAsync, P.coral);
};

// ── Scene 8 · fast_lane_semi_async_megaengine (2213f, stable=[1038, 1881]) ──
export const fastLaneSemiAsync: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beats:
  // Diminishing returns in trainer scaling + carving small slice: @156..552
  // Fast MegaEngine semi-async fast lane + direct KV migration (0 reprefill): @684..1236
  // Tagging each segment (v_s, log pi_beh): @1404..1614
  // P90 staleness -37%: @1734..1926; P99 staleness -68%, 0 throughput loss: @1956..2172
  const sCurve = ramp(f, 120, 34) * fall(f, 880, 38);
  const sMigrate = ramp(f, 880, 36) * fall(f, 1680, 38);
  const sBars = ramp(f, 1680, 38);

  const aCurve = env * spot(Math.max(sCurve, sMigrate * 0.55, sBars * 0.45), 0.34);
  const aMigrate = env * spot(Math.max(sMigrate, sBars * 0.65), 0.34);
  const aBars = env * spot(sBars, 0.32);

  // ── LEFT-TOP: Trainer Scaling Diminishing-Returns Curve (x=140..940, y=135..410) ──
  const cx0 = 150;
  const cW = 760;
  const cy0 = 405;
  const cH = 245;

  axesGrid(g, cx0, cy0, cW, cH, 4, aCurve);
  ink(g, 'Trainer Scaling · 边际收益递减', cx0 + cW * 0.5, 118, 25, aCurve, P.white, 'center', 'anchor', 700);
  ink(g, 'Speed', cx0 + 12, cy0 - cH - 16, 20, aCurve * 0.72, P.gloss, 'left');
  ink(g, 'Nodes', cx0 + cW - 10, cy0 + 28, 20, aCurve * 0.72, P.gloss, 'right');

  // Concave scaling curve y = 1 - exp(-3.4 * u)
  const scaleFn = (u: number) => (1 - Math.exp(-3.6 * u)) / (1 - Math.exp(-3.6));
  const curvePts: XY[] = Array.from({length: 56}, (_, i) => {
    const u = i / 55;
    return [cx0 + cW * u, cy0 - cH * scaleFn(u)];
  });
  g.path(trace(curvePts, Math.max(0.35, ramp(f, 140, 56))), P.orange, 3.0, aCurve, true);

  // Carving off a small golden Fast MegaEngine slice from right edge (u: 0.88..1.00)
  const carveOn = ramp(f, 280, 54);
  const uCut = mix(1.0, 0.86, carveOn);
  const xCut = cx0 + cW * uCut;
  const yCut = cy0 - cH * scaleFn(uCut);
  const yFull = cy0 - cH * scaleFn(1.0);

  if (carveOn > 0.01) {
    // Golden carved slice on the right end of the node pool
    matteBox(g, [xCut, cy0 - cH * 0.96, cx0 + cW - xCut, cH * 0.96], P.gold, aCurve * carveOn * 0.45, {
      fillA: 0.55,
      line: P.gold,
      st: 1.5,
      main: true,
    });
    g.dot(xCut, yCut, 6.0, P.gold, aCurve * carveOn);
    g.dot(cx0 + cW, yFull, 5.5, P.orange, aCurve * carveOn);
    // Tiny vertical drop callout: barely slows a gradient step!
    g.line([xCut, yCut, cx0 + cW, yCut], P.white, 1.2, aCurve * carveOn * 0.75, false, false, true);
    ink(g, 'Fast Slice', (xCut + cx0 + cW) * 0.5, cy0 - 24, 20, aCurve * carveOn, P.gold, 'center', 'anchor', 700);
    ink(g, 'Step Loss ≈ 0', xCut - 18, yCut - 18, 20, aCurve * ramp(f, 460, 34), P.lightCyan, 'right');
  }

  // ── LEFT-BOTTOM: Zero-Reprefill Direct KV Migration (x=150..910, y=500..770) ──
  const my = 560;
  const slideU = ramp(f, 960, 88); // straggler KV smoothly slides directly into Fast MegaEngine!

  ink(g, 'Direct KV Migration · 零重填直迁', cx0 + cW * 0.5, 488, 25, aMigrate, P.white, 'center', 'anchor', 700);

  // Source slot (Regular Pool) and Target slot (Fast MegaEngine)
  surround(g, [cx0, my - 10, 270, 72], P.axis, aMigrate * 0.7, 1.4, true, true);
  ink(g, 'Regular Pool', cx0 + 135, my - 30, 20, aMigrate * 0.75, P.gloss);

  surround(g, [cx0 + 420, my - 10, 340, 72], P.gold, aMigrate, 1.7, true, false);
  ink(g, 'Fast MegaEngine', cx0 + 590, my - 30, 21, aMigrate, P.gold, 'center', 'anchor', 700);

  // Clean transfer arrow between pools
  g.line([cx0 + 278, my + 26, cx0 + 412, my + 26], P.gold, 2.2, aMigrate, true);
  ink(g, '0 Reprefill', cx0 + 345, my + 4, 20, aMigrate * ramp(f, 1180, 36), P.green);

  // Moving KV Bar: intact green prefix + golden fast-decode continuation growing as it lands!
  const kvX = mix(cx0 + 16, cx0 + 436, slideU);
  const preW = 148;
  const decW = 46 + 106 * ramp(f, 1180, 70);
  matteBox(g, [kvX, my + 4, preW, 44], P.green, aMigrate, {fillA: 0.86, line: P.white, st: 1.25, main: true});
  ink(g, 'Live KV', kvX + preW * 0.5, my + 27, 20, aMigrate, P.bg, 'center', 'anchor', 700);

  matteBox(g, [kvX + preW, my + 4, decW, 44], P.gold, aMigrate * mix(0.65, 1, slideU), {
    fillA: 0.86,
    line: P.white,
    st: 1.25,
    main: true,
  });

  // Per-segment policy version & behavior log-prob tag (write 1410..1460 — done long before stable=1881!)
  const tagWrite = ramp(f, 1410, 50);
  if (tagWrite > 0.005) {
    tex(
      g,
      `\\left(${col(P.cyan, 'v_s')},\\; ${col(P.gold, '\\log \\pi_{\\text{beh}}')}\\right)`,
      cx0 + 590,
      my + 108,
      30,
      {a: aMigrate, write: tagWrite},
    );
  }

  // ── RIGHT APPARATUS: Two Crisp Shrinking Matte Staleness Bars (x=1120..1800) ──
  const bx0 = 1130;
  const bW = 650;
  const bY0 = 670;
  const bH = 440;
  const bCx = bx0 + bW * 0.5;

  ink(g, 'Off-Policy Staleness Reduction', bCx, 118, 26, aBars, P.white, 'center', 'anchor', 700);
  ink(g, '离策略陈旧度大幅压缩', bCx, 154, 20, aBars * 0.78, P.gloss);

  axesGrid(g, bx0, bY0, bW, bH, 4, aBars);

  const p90Shrink = ramp(f, 1740, 66); // shrinks 1.00 -> 0.63 (-37%)
  const p99Shrink = ramp(f, 1950, 66); // shrinks 1.00 -> 0.32 (-68%)
  const fullBarH = 380;
  const barW = 165;
  const p90X = bx0 + 105;
  const p99X = bx0 + 385;

  // Baseline ghost outlines (100% dashed coral)
  surround(g, [p90X, bY0 - fullBarH, barW, fullBarH], P.coral, aBars * 0.7, 1.5, true, true);
  surround(g, [p99X, bY0 - fullBarH, barW, fullBarH], P.coral, aBars * 0.7, 1.5, true, true);

  // Shrinking solid matte bars (smoothly cross-fading coral -> cyan/green as they plunge!)
  const h90 = fullBarH * mix(1.0, 0.63, p90Shrink);
  const h99 = fullBarH * mix(1.0, 0.32, p99Shrink);

  blendBox(g, [p90X, bY0 - h90, barW, h90], P.coral, P.cyan, p90Shrink, aBars, {
    fillA: 0.84,
    line: P.white,
    st: 1.3,
    main: true,
  });
  blendBox(g, [p99X, bY0 - h99, barW, h99], P.coral, P.green, p99Shrink, aBars, {
    fillA: 0.84,
    line: P.white,
    st: 1.3,
    main: true,
  });

  // Downward drop arrows inside the ghost region!
  if (p90Shrink > 0.05) {
    g.line([p90X + barW * 0.5, bY0 - fullBarH + 10, p90X + barW * 0.5, bY0 - h90 - 10], P.gold, 2.2, aBars * p90Shrink, true);
    ink(g, '-37%', p90X + barW * 0.5, bY0 - fullBarH - 28, 36, aBars * p90Shrink, P.gold, 'center', 'anchor', 700);
  }
  if (p99Shrink > 0.05) {
    g.line([p99X + barW * 0.5, bY0 - fullBarH + 10, p99X + barW * 0.5, bY0 - h99 - 10], P.gold, 2.2, aBars * p99Shrink, true);
    ink(g, '-68%', p99X + barW * 0.5, bY0 - fullBarH - 28, 36, aBars * p99Shrink, P.gold, 'center', 'anchor', 700);
  }

  ink(g, 'P90 Staleness', p90X + barW * 0.5, bY0 + 34, 23, aBars, P.white, 'center', 'anchor', 700);
  ink(g, 'P99 Staleness', p99X + barW * 0.5, bY0 + 34, 23, aBars, P.white, 'center', 'anchor', 700);

  // Zero throughput loss confirmation below bars
  ink(g, '0% Throughput Loss · 吞吐零损失', bCx, 760, 24, aBars * ramp(f, 2090, 36), P.green, 'center', 'anchor', 700);
};
