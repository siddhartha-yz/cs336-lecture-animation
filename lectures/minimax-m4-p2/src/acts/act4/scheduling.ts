// Act 4.4–4.8: Open vs Closed-World question, Fig 22 Predictive Scheduling, 5–10s In-Place P/D Hot-Switch,
// Windowed FIFO straggler dilemma, and Fast MegaEngine semi-async fast lane.
import {
  P,
  check,
  clamp,
  cycle,
  dial,
  glassBar,
  glassPanel,
  hPath,
  header,
  ink,
  intervals,
  lin,
  mix,
  mono,
  packet,
  pulse,
  ramp,
  tex,
  trace,
  type Draw,
  type XY,
} from './kit';

// ── 4.4 · open_vs_closed_world_scheduling_question (1843f + 180f hold, stable=[874, 1567]) ──
// CRITICAL: Keep (960, 843) and y = 780..890 COMPLETELY CLEAR for the 180f #FFD43B countdown arc!
export const openVsClosedQuestion: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);

  header(
    g,
    '动态 P/D 调度的真正难题 · Dynamic P/D Scheduling',
    '为何响应式自动扩缩容在智能体强化学习中总是慢半拍？',
    'QUESTION · §6.4',
    a0,
    P.gold,
  );

  const openOn = Math.max(a0 * 0.45, ramp(f, 360, 36));
  const reactOn = ramp(f, 582, 36);
  const rlOn = Math.max(a0 * 0.45, ramp(f, 900, 36));
  const lagOn = ramp(f, 1068, 36);
  const qOn = ramp(f, 1470, 36);

  // Two balanced panels strictly in y = 152 .. 668 (leaving huge bottom room for question banner + countdown arc).
  const PY = 152;
  const PH = 516;
  const PW = 824;
  const LX = 96;
  const RX = 1000;

  // ── LEFT PANEL: RL Rollout Cluster (x=96..920) ──
  glassPanel(g, [LX, PY, PW, PH], P.cyan, rlOn, {fillA: 0.22, line: P.cyan, st: 2.2, glow: 8 * rlOn});
  ink(g, 'RL Rollout Cluster · 强化学习集群', LX + PW / 2, PY + 38, 26, rlOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Bursty Tool-Return Waves · 突发工具返回波峰', LX + PW / 2, PY + 72, 20, rlOn * 0.88, P.lightCyan);

  // Active sandbox wave indicator strip at top of RL panel (hinting at internal structure!).
  intervals(g, [LX + 42, PY + 96, PW - 84, 34], 16, rlOn * 0.9, {
    c1: P.blue,
    c2: P.bg,
    hi1: P.cyan,
    hi2: P.lightCyan,
    lit: (i) => pulse(f, 76, i * 0.14),
    glow: 6,
  });
  ink(g, 'Thousands of Active Sandbox Sessions · 数千条并发沙箱会话', LX + PW / 2, PY + 150, 20, rlOn * 0.82, P.gloss);

  // RL Burst Demand vs Lagging Reactive Scaling plot (y = 330..570).
  const gX0 = LX + 68;
  const gX1 = LX + PW - 48;
  const gY0 = PY + 426; // floor (578)
  const gY1 = PY + 216; // ceiling (368)
  const gW = gX1 - gX0;
  const gH = gY0 - gY1;

  g.line([gX0, gY0, gX1, gY0], P.axis, 1.8, rlOn, true);
  g.line([gX0, gY0, gX0, gY1 - 14], P.axis, 1.8, rlOn, true);
  ink(g, 'Prefill Load', gX0 + 8, gY1 - 24, 20, rlOn * 0.85, P.gloss, 'left');

  const rlWave = (u: number) =>
    0.18 +
    0.66 * Math.exp(-Math.pow((u - 0.28) / 0.085, 2)) +
    0.72 * Math.exp(-Math.pow((u - 0.72) / 0.095, 2));
  const rlLag = (u: number) => rlWave(Math.max(0, u - 0.14));

  const rlDemandPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    return [gX0 + gW * u, gY0 - gH * rlWave(u)];
  });
  const rlLagPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    return [gX0 + gW * u, gY0 - gH * rlLag(u)];
  });

  // Shaded starvation / mismatch zone between demand and lagging capacity.
  if (lagOn > 0.01) {
    const polyPts: XY[] = [...rlDemandPts, ...[...rlLagPts].reverse()];
    g.poly(polyPts, {fill: P.coral, a: 0.24 * lagOn * rlOn, line: P.coral, st: 0, main: false});
  }
  g.path(trace(rlDemandPts, Math.max(0.25, ramp(f, 940, 64))), P.cyan, 3.6, rlOn, true, false, 10 * rlOn);
  if (lagOn > 0.01) {
    g.path(trace(rlLagPts, lagOn), P.orange, 3, lagOn * rlOn, false, true, 6 * lagOn);
  }
  ink(g, 'Demand Spike', gX0 + gW * 0.28, gY1 + 14, 20, rlOn, P.cyan);
  ink(g, 'Reactive Lag · 滞后空转', gX0 + gW * 0.74, gY1 + 14, 20, lagOn * rlOn, P.coral);

  // Bottom readout inside RL panel.
  ink(g, 'P/D Nodes Starved While Switching Catches Up', LX + PW / 2, PY + PH - 34, 21, Math.max(rlOn * 0.35, lagOn), P.orange);

  // ── RIGHT PANEL: Open-World LLM Serving (x=1000..1824) ──
  glassPanel(g, [RX, PY, PW, PH], P.coral, openOn, {fillA: 0.22, line: P.coral, st: 2.2, glow: 8 * openOn});
  ink(g, 'Open-World LLM Serving · 开放世界在线服务', RX + PW / 2, PY + 38, 26, openOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Unpredictable External Users · 外部请求随机空降', RX + PW / 2, PY + 72, 20, openOn * 0.88, P.coral);

  // Opaque fog strip representing unknown future user arrivals.
  glassPanel(g, [RX + 42, PY + 96, PW - 84, 54], P.axis, openOn * 0.85, {
    fillA: 0.26,
    line: P.axis,
    st: 1.4,
    dashed: true,
    glow: 0,
    main: false,
  });
  ink(g, '?  ?  ?   Unobservable External Traffic · 未来流量完全不可见   ?  ?  ?', RX + PW / 2, PY + 124, 20, openOn * 0.9, P.gloss);

  // Open-world erratic demand & trailing step autoscaler plot.
  const rX0 = RX + 68;
  const rX1 = RX + PW - 48;
  const rW = rX1 - rX0;
  g.line([rX0, gY0, rX1, gY0], P.axis, 1.8, openOn, true);
  g.line([rX0, gY0, rX0, gY1 - 14], P.axis, 1.8, openOn, true);
  ink(g, 'Queue Load', rX0 + 8, gY1 - 24, 20, openOn * 0.85, P.gloss, 'left');

  const openWave = (u: number) =>
    0.22 +
    0.58 * Math.exp(-Math.pow((u - 0.24) / 0.06, 2)) +
    0.42 * Math.exp(-Math.pow((u - 0.54) / 0.07, 2)) +
    0.66 * Math.exp(-Math.pow((u - 0.8) / 0.075, 2));
  const openStep = (u: number) => {
    const delayed = Math.max(0, u - 0.13);
    return Math.round(openWave(delayed) * 5) / 5;
  };

  const openPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    return [rX0 + rW * u, gY0 - gH * openWave(u)];
  });
  const stepPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    return [rX0 + rW * u, gY0 - gH * openStep(u)];
  });
  g.path(trace(openPts, Math.max(0.25, ramp(f, 440, 64))), P.coral, 3.4, openOn, true, false, 8 * openOn);
  if (reactOn > 0.01) {
    g.path(trace(stepPts, reactOn), P.gold, 2.8, reactOn * openOn, false, true);
  }
  ink(g, 'Random User Bursts', rX0 + rW * 0.24, gY1 + 14, 20, openOn, P.coral);
  ink(g, 'Trailing Autoscaler', rX0 + rW * 0.72, gY1 + 14, 20, reactOn * openOn, P.gold);
  ink(g, 'Only Reacts After Trailing Queue Metrics Spike', RX + PW / 2, PY + PH - 34, 21, Math.max(openOn * 0.35, reactOn), P.gloss);

  // ── CENTER-LOWER QUESTION BANNER (y = 690 .. 766; >= 31px CLEAR above countdown top at y=797!) ──
  if (qOn > 0.01) {
    glassPanel(g, [180, 690, 1560, 76], P.gold, qOn, {
      fillA: 0.32,
      line: P.gold,
      st: 2.4,
      glow: 14 * qOn,
    });
    ink(
      g,
      'RL 集群具备何种结构特性，使 Forge 能事前预判需求波峰？',
      960,
      716,
      25,
      qOn,
      P.gold,
      'center',
      'question',
      700,
    );
    ink(
      g,
      'What structural property lets Forge predict RL demand waves before they arrive?',
      960,
      746,
      21,
      qOn * 0.94,
      P.white,
      'center',
      'question',
    );
  }
};

// ── 4.5 · predictive_rollout_scheduling_fig22_reveal (2001f, stable=[946, 1701]) ──
export const predictiveSchedulingFig22: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Fig 22 · 封闭系统确定性与预测式 Rollout 调度',
    'AFlow 全局会话表 + 统一轨迹预测器（每 5 s 上报）→ Forge 前瞻成本调度',
    'FIG 22 · REVEAL',
    a0,
    P.gold,
  );

  // Beat-synced reveals.
  const closedOn = Math.max(a0 * 0.45, ramp(f, 174, 34));
  const pill1 = Math.max(closedOn * 0.4, ramp(f, 282, 28));
  const pill2 = Math.max(closedOn * 0.4, ramp(f, 360, 28));
  const pill3 = Math.max(closedOn * 0.4, ramp(f, 474, 28));
  const tblOn = Math.max(a0 * 0.36, ramp(f, 666, 36));
  const predOn = Math.max(a0 * 0.34, ramp(f, 822, 36));
  const rep5sOn = ramp(f, 1248, 34);
  const costOn = Math.max(a0 * 0.34, ramp(f, 1374, 36));
  const profOn = Math.max(costOn * 0.5, ramp(f, 1470, 32));
  const act1On = Math.max(a0 * 0.25, ramp(f, 1548, 32));
  const act2On = Math.max(a0 * 0.25, ramp(f, 1680, 32));
  const act3On = Math.max(a0 * 0.25, ramp(f, 1794, 32));

  // ── TOP REVEAL STRIP: Closed-World Determinism (y=146..226) ──
  glassPanel(g, [96, 146, 1728, 78], P.gold, closedOn, {fillA: 0.26, line: P.gold, st: 2, glow: 10 * closedOn});
  ink(g, 'Closed-World Determinism · 封闭全局可控系统', 132, 185, 25, closedOn, P.gold, 'left', 'anchor', 700);

  const pills = [
    {x: 730, w: 320, a: pill1, txt: 'Bounded Concurrency · 有界并发'},
    {x: 1072, w: 356, a: pill2, txt: 'Tracked Turns & Tools · 全局追踪'},
    {x: 1450, w: 352, a: pill3, txt: 'Deterministic Arrivals · 确定到达'},
  ] as const;
  pills.forEach((p) => {
    glassPanel(g, [p.x, 162, p.w, 46], P.cyan, p.a, {fillA: 0.28, line: P.cyan, st: 1.4, glow: 0, main: false});
    ink(g, p.txt, p.x + p.w / 2, 186, 20, p.a, P.white);
  });

  // ── LEFT COLUMN (x=96..636): AFlow Session Table + Unified Trajectory Predictor ──
  glassPanel(g, [96, 258, 540, 260], P.cyan, tblOn, {fillA: 0.28, line: P.cyan, st: 2, glow: 8 * tblOn});
  ink(g, 'AFlow Global Session Table · 全局会话表', 366, 290, 23, tblOn, P.white, 'center', 'anchor', 700);
  // Table header + 4 clean monospace rows.
  g.line([118, 344, 614, 344], P.cyan, 1.2, tblOn * 0.6);
  ink(g, 'Session', 166, 326, 20, tblOn * 0.85, P.lightCyan);
  ink(g, 'Tool ETA', 290, 326, 20, tblOn * 0.85, P.lightCyan);
  ink(g, 'Out Tok', 420, 326, 20, tblOn * 0.85, P.lightCyan);
  ink(g, 'Rem Turns', 550, 326, 20, tblOn * 0.85, P.lightCyan);

  const rows = [
    ['S-104', '2.1 s', '1,240', '3', P.white],
    ['S-287', '4.8 s', '3,810', '5', P.white],
    ['S-412', '1.4 s', '890', '2', P.white],
    ['S-891', '14.2 s', '9,420', '18', P.gold],
  ] as const;
  rows.forEach(([id, eta, tok, turns, color], i) => {
    const ry = 372 + i * 34;
    if (i === 3) {
      g.gradRect([118, ry - 15, 496, 30], P.gold, P.bg, {dir: 'x', line: P.gold, st: 1, a: tblOn * 0.34, main: false});
    }
    mono(g, id, 166, ry, 20, tblOn, color);
    mono(g, eta, 290, ry, 20, tblOn, color);
    mono(g, tok, 420, ry, 20, tblOn, color);
    mono(g, turns, 550, ry, 20, tblOn, color);
  });

  // Vertical zoomRibbon feeding Session Table -> Predictor (y=518..564).
  g.zoomRibbon([246, 486, 518], [216, 516, 564], P.cyan, {
    fill2: P.lightCyan,
    line: P.cyan,
    st: 1.6,
    a: predOn * 0.85,
    fillAlpha: 0.28,
  });

  // Unified Trajectory Predictor (x=96..636, y=564..836).
  glassPanel(g, [96, 564, 540, 272], P.lightCyan, predOn, {fillA: 0.3, line: P.lightCyan, st: 2.2, glow: 10 * predOn});
  ink(g, 'Unified Trajectory Predictor', 366, 598, 24, predOn, P.white, 'center', 'anchor', 700);
  ink(g, '统一轨迹预测器 · Model-Based', 366, 628, 20, predOn * 0.88, P.lightCyan);

  // Predicted demand waveform inside Predictor card (y=660..766).
  const px0 = 132;
  const pw = 468;
  const pyBase = 758;
  const pCurve: XY[] = Array.from({length: 41}, (_, i) => {
    const u = i / 40;
    const h = 18 + 68 * Math.exp(-Math.pow((u - 0.36) / 0.16, 2)) + 38 * Math.exp(-Math.pow((u - 0.78) / 0.08, 2));
    return [px0 + pw * u, pyBase - h];
  });
  g.poly([[px0, pyBase], ...pCurve, [px0 + pw, pyBase]], {
    fill: P.cyan,
    fill2: P.bg,
    a: predOn * 0.32,
    line: P.cyan,
    st: 0,
    main: false,
  });
  g.path(pCurve, P.cyan, 3, predOn, false, false, 8 * predOn);
  g.line([px0, pyBase, px0 + pw, pyBase], P.axis, 1.4, predOn * 0.75);
  ink(g, 'Tool Time · Output Tokens · Turns · Gen Len', 366, 804, 20, predOn * 0.9, P.gloss);

  // ── 5 s REPORTING BRIDGE (x=636..752) ──
  const bridgePath = hPath([636, 590], [752, 540]);
  g.path(bridgePath, P.gold, 3, Math.max(predOn * 0.4, rep5sOn), false, false, 8 * rep5sOn);
  packet(g, bridgePath, cycle(f, 60, 0), P.gold, Math.max(predOn * 0.3, rep5sOn), 6);
  packet(g, bridgePath, cycle(f, 60, 0.5), P.white, Math.max(predOn * 0.3, rep5sOn), 5);
  ink(g, 'Every 5 s', 694, 514, 22, Math.max(predOn * 0.35, rep5sOn), P.gold, 'center', 'anchor', 700);
  ink(g, '每 5 s 上报', 694, 622, 20, Math.max(predOn * 0.35, rep5sOn), P.gloss);

  // ── CENTER HERO: Forge Lookahead Cost Model (x=752..1264, y=258..836) ──
  glassPanel(g, [752, 258, 512, 578], P.gold, costOn, {fillA: 0.28, line: P.gold, st: 2.4, glow: 12 * costOn});
  ink(g, 'Forge Lookahead Cost Model', 1008, 294, 25, costOn, P.white, 'center', 'anchor', 700);
  ink(g, '前瞻成本优化求解器', 1008, 326, 20, costOn * 0.88, P.gold);

  // Crisp LaTeX cost objective: write starts at 1390, ends at 1438 (well between stableFrames 946 & 1701).
  glassPanel(g, [782, 356, 452, 92], P.bg, costOn, {fillA: 0.6, line: P.axis, st: 1.4, glow: 0, main: false});
  tex(g, '\\min_{\\pi} \\sum_{t} \\big( C_{\\text{queue}}(t) + C_{\\text{switch}}(t) \\big)', 1008, 402, 27, {
    a: costOn,
    color: P.white,
    write: ramp(f, 1390, 48),
    glow: 6 * costOn,
  });

  // Mini lookahead horizon plot comparing Sustained Wave vs Brief Spike (y=486..654).
  const hx0 = 796;
  const hw = 424;
  const hyBase = 636;
  g.line([hx0, hyBase, hx0 + hw, hyBase], P.axis, 1.5, costOn * 0.8);
  const horizonWave: XY[] = Array.from({length: 41}, (_, i) => {
    const u = i / 40;
    const sustained = 96 * Math.exp(-Math.pow((u - 0.34) / 0.16, 2));
    const brief = 72 * Math.exp(-Math.pow((u - 0.78) / 0.045, 2));
    return [hx0 + hw * u, hyBase - Math.max(sustained, brief)];
  });
  g.path(horizonWave, P.green, 3, costOn, false, false, 8 * costOn);
  // Pre-switch lead line ahead of sustained wave!
  const leadX = hx0 + hw * 0.15;
  g.line([leadX, hyBase, leadX, 502], P.gold, 2, costOn, false, true);
  ink(g, 'Switch Early', leadX + 8, 504, 20, costOn, P.gold, 'left');
  ink(g, 'Sustained', hx0 + hw * 0.38, 660, 20, costOn, P.green);
  ink(g, 'Brief Spike', hx0 + hw * 0.78, 660, 20, costOn, P.cyan);

  // Embedded Live P/D Profiles & HBM KV Capacity sub-card (y=694..812).
  glassPanel(g, [782, 694, 452, 118], P.blue, profOn, {fillA: 0.32, line: P.blue, st: 1.8, glow: 6 * profOn, main: false});
  ink(g, 'Live P/D Profile Tables · 实时画像', 1008, 732, 22, profOn, P.white, 'center', 'anchor', 700);
  ink(g, 'HBM KV Capacity & Switch Overhead', 1008, 774, 20, profOn * 0.9, P.lightCyan);

  // ── RIGHT COLUMN: 3 Proactive Scheduling Actions (x=1356..1824) ──
  const actions = [
    {y: 258, c: P.green, a: act1On, title: 'Sustained Wave · 持续波峰', sub: 'Proactive P/D Hot-Switch · 提前切换'},
    {y: 462, c: P.cyan, a: act2On, title: 'Brief Spike · 短暂毛刺', sub: 'Queue Absorb · 队列平滑吸收'},
    {y: 666, c: P.gold, a: act3On, title: 'Top-K Long Tail · 预测长尾', sub: 'Early Route → Fast MegaEngine'},
  ] as const;

  actions.forEach((act, idx) => {
    const cy = act.y + 85;
    const pCurveOut = hPath([1264, 420 + idx * 120], [1356, cy]);
    g.path(pCurveOut, act.c, 2.6, act.a * costOn * 0.9, false, false, 6 * act.a);
    packet(g, pCurveOut, cycle(f, 72, idx * 0.33), act.c, act.a * costOn, 5.5);

    glassPanel(g, [1356, act.y, 468, 170], act.c, act.a, {fillA: 0.32, line: act.c, st: 2.2, glow: 10 * act.a});
    ink(g, act.title, 1590, act.y + 62, 23, act.a, P.white, 'center', 'anchor', 700);
    ink(g, act.sub, 1590, act.y + 114, 20, act.a * 0.92, act.c);
  });
};

// ── 4.6 · inplace_pd_hot_switch_5_10s (2272f, stable=[1054, 1931]) ──────────
export const inplaceHotSwitch: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    '5–10 s 原地 P/D 热切换与吞吐跃升',
    '预捕获虚拟地址图 + 按需物理显存映射 → +51% 对比固定切分 · +13% 对比滞后响应',
    'HOT-SWITCH · 5–10 s',
    a0,
    P.green,
  );

  // Beat-synced reveals.
  const dialOn = Math.max(a0 * 0.38, ramp(f, 318, 36));
  const vMemOn = Math.max(a0 * 0.45, ramp(f, 600, 36));
  const pMemOn = Math.max(a0 * 0.4, ramp(f, 940, 38));
  const swProgress = ramp(f, 1080, 180); // smooth 0 -> 1 cross-fade from Prefill to Decode (no hard cuts!)
  const prefixOn = Math.max(a0 * 0.3, ramp(f, 1422, 36));
  const chartOn = Math.max(a0 * 0.35, ramp(f, 1620, 38));
  const lift51On = ramp(f, 1764, 40);
  const lift13On = ramp(f, 2064, 40);

  // ── LEFT HALF (x=96..980): Virtual-to-Physical Memory Map ──
  glassPanel(g, [96, 154, 884, 686], P.blue, Math.max(a0 * 0.4, vMemOn), {
    fillA: 0.14,
    line: P.blue,
    st: 2,
    glow: 4 * vMemOn,
  });
  ink(g, 'In-Place Memory Map · 原地虚拟/物理映射', 538, 190, 25, vMemOn, P.white, 'center', 'anchor', 700);

  // Upper: Reserved Virtual Address Ranges (y=222..388).
  g.rect([126, 222, 824, 166], P.axis, 1.6, vMemOn * 0.8, true, true);
  ink(g, 'Reserved Virtual Address Ranges · 保留虚拟地址段', 538, 248, 20, vMemOn * 0.9, P.gloss);

  // Prefill pre-captured graph chamber (fades smoothly from bright to standby via 1 - swProgress).
  const preA = mix(1, 0.42, swProgress) * vMemOn;
  glassPanel(g, [152, 274, 360, 96], P.cyan, preA, {
    fillA: 0.38,
    line: P.cyan,
    st: 2.2,
    glow: 12 * (1 - swProgress) * vMemOn,
    main: false,
  });
  ink(g, 'Prefill Runtime & Graph', 332, 310, 22, preA, P.white, 'center', 'anchor', 700);
  mono(g, 'VA: 0x1000..0x4FFF', 332, 344, 20, preA * 0.9, P.lightCyan);

  // Decode pre-captured graph chamber (brightens smoothly via swProgress).
  const decA = mix(0.42, 1, swProgress) * vMemOn;
  glassPanel(g, [564, 274, 360, 96], P.green, decA, {
    fillA: 0.38,
    line: P.green,
    st: 2.2,
    glow: 12 * swProgress * vMemOn,
    main: false,
  });
  ink(g, 'Decode Runtime & Graph', 744, 310, 22, decA, P.white, 'center', 'anchor', 700);
  mono(g, 'VA: 0x5000..0x8FFF', 744, 344, 20, decA * 0.9, P.green);

  // Dual-layer smooth zoomRibbons mapping VA -> Physical HBM (ZERO threshold ternaries!).
  g.zoomRibbon([192, 472, 388], [156, 604, 526], P.cyan, {
    fill2: P.bg,
    line: P.cyan,
    st: 2,
    a: pMemOn * (1 - swProgress * 0.78),
    fillAlpha: 0.36,
    glow: 8 * (1 - swProgress),
  });
  g.zoomRibbon([604, 884, 388], [156, 604, 526], P.green, {
    fill2: P.bg,
    line: P.green,
    st: 2,
    a: pMemOn * mix(0.18, 1, swProgress),
    fillAlpha: 0.36,
    glow: 8 * swProgress,
  });
  ink(g, 'On-Demand Physical Mapping · 按需映射物理显存', 538, 456, 20, pMemOn, P.gold);

  // Lower: Physical Accelerator HBM Pool (y=526..682).
  glassPanel(g, [126, 526, 824, 156], P.purple, pMemOn, {fillA: 0.2, line: P.purple, st: 2, glow: 6 * pMemOn});
  ink(g, 'Physical Accelerator HBM · 物理加速卡显存', 538, 554, 21, pMemOn, P.white, 'center', 'anchor', 700);

  // Active Weight Shards chamber (dual-layer cross-fade cyan -> green).
  glassPanel(g, [152, 582, 456, 80], P.cyan, pMemOn * (1 - swProgress), {
    fillA: 0.42,
    line: P.cyan,
    st: 2,
    glow: 8,
    main: false,
  });
  glassPanel(g, [152, 582, 456, 80], P.green, pMemOn * swProgress, {
    fillA: 0.42,
    line: P.green,
    st: 2,
    glow: 10,
    main: false,
  });
  ink(g, 'Prefill Weights Active', 380, 622, 22, pMemOn * (1 - swProgress), P.white, 'center', 'anchor', 700);
  ink(g, 'Decode Weights Resharded', 380, 622, 22, pMemOn * swProgress, P.white, 'center', 'anchor', 700);

  // Protected KV Prefix Vault (never wiped!).
  glassPanel(g, [628, 582, 296, 80], P.gold, prefixOn, {
    fillA: 0.36,
    line: P.gold,
    st: 2.2,
    glow: 10 * prefixOn,
    main: false,
  });
  ink(g, 'Prefixes Intact · 前缀零丢', 776, 610, 21, prefixOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Seamless Resume', 776, 642, 20, prefixOn * 0.9, P.gold);

  // Stopwatch Dial Strip (y=710..820).
  dial(g, 208, 766, 36, mix(0.18, 0.92, swProgress), P.gold, dialOn, 1);
  ink(g, '5–10 s', 274, 750, 38, dialOn, P.gold, 'left', 'number', 700);
  ink(g, 'In-Place P/D Hot-Switch · 原地热切换', 426, 748, 22, dialOn, P.white, 'left', 'anchor', 700);
  ink(g, 'Zero Extra Overhead Beyond Weight Resharding', 274, 796, 20, dialOn * 0.88, P.gloss, 'left');

  // ── RIGHT HALF (x=1036..1824): End-to-End Throughput Lift Bar Chart ──
  glassPanel(g, [1036, 154, 788, 686], P.green, chartOn, {fillA: 0.14, line: P.green, st: 2, glow: 6 * chartOn});
  ink(g, 'Effective Rollout Throughput · 有效采样吞吐', 1430, 192, 25, chartOn, P.white, 'center', 'anchor', 700);
  ink(g, 'End-to-End Measured Cluster Throughput', 1430, 224, 20, chartOn * 0.85, P.gloss);

  const floorY = 720;
  const maxBarH = 390; // top = 330
  g.line([1088, floorY, 1776, floorY], P.white, 2, chartOn);

  // Proportional bar heights: Fixed = 1.00, Reactive = 1.51/1.13 = 1.336, Predictive = 1.51
  const hFix = maxBarH * (1.0 / 1.55) * chartOn;
  const hRea = maxBarH * (1.336 / 1.55) * Math.max(chartOn * 0.35, lift13On);
  const hPre = maxBarH * (1.51 / 1.55) * Math.max(chartOn * 0.4, lift51On);

  const bx1 = 1126;
  const bx2 = 1352;
  const bx3 = 1578;
  const bw = 156;

  // Bar 1: Fixed P/D Split
  glassBar(g, [bx1, floorY - hFix, bw, hFix], P.blue, chartOn, {fillA: 0.34, glow: 0});
  ink(g, 'Fixed P/D', bx1 + bw / 2, floorY + 34, 22, chartOn, P.white, 'center', 'anchor', 700);
  ink(g, '固定切分', bx1 + bw / 2, floorY + 64, 20, chartOn * 0.85, P.gloss);

  // Bar 2: Reactive Lagging P/D
  const aRea = Math.max(chartOn * 0.35, lift13On);
  glassBar(g, [bx2, floorY - hRea, bw, hRea], P.orange, aRea, {fillA: 0.38, glow: 6 * lift13On});
  ink(g, 'Reactive P/D', bx2 + bw / 2, floorY + 34, 22, aRea, P.white, 'center', 'anchor', 700);
  ink(g, '滞后响应', bx2 + bw / 2, floorY + 64, 20, aRea * 0.85, P.gloss);

  // Bar 3: Forge Predictive P/D (Hero Bar)
  const aPre = Math.max(chartOn * 0.4, lift51On);
  glassBar(g, [bx3, floorY - hPre, bw, hPre], P.green, aPre, {fillA: 0.44, glow: 14 * lift51On});
  ink(g, 'Forge Predictive', bx3 + bw / 2, floorY + 34, 22, aPre, P.green, 'center', 'anchor', 700);
  ink(g, '预测式热切换', bx3 + bw / 2, floorY + 64, 20, aPre * 0.92, P.white);

  // Clean horizontal reference lines & Hero Lift Badges cleanly above bars (y = 260..326).
  if (lift51On > 0.01) {
    const yFixTop = floorY - hFix;
    const yPreTop = floorY - hPre;
    g.line([bx1 + bw, yFixTop, bx3, yFixTop], P.green, 1.8, lift51On * 0.72, false, false, true);
    g.line([bx1 + bw / 2, yFixTop - 8, bx1 + bw / 2, yPreTop - 36], P.green, 2.2, lift51On, true);
    glassPanel(g, [1096, 258, 300, 64], P.green, lift51On, {fillA: 0.36, line: P.green, st: 2, glow: 12 * lift51On, main: false});
    ink(g, '+51%', 1172, 290, 36, lift51On, P.green, 'center', 'number', 700);
    ink(g, 'vs Fixed P/D', 1304, 290, 21, lift51On, P.white);
  }

  if (lift13On > 0.01) {
    const yReaTop = floorY - hRea;
    g.line([bx2 + bw, yReaTop, bx3, yReaTop], P.gold, 1.8, lift13On * 0.8, false, false, true);
    glassPanel(g, [1458, 258, 326, 64], P.gold, lift13On, {fillA: 0.36, line: P.gold, st: 2, glow: 12 * lift13On, main: false});
    ink(g, '+13%', 1532, 290, 36, lift13On, P.gold, 'center', 'number', 700);
    ink(g, 'vs Reactive P/D', 1680, 290, 21, lift13On, P.white);
  }
};

// ── 4.7 · windowed_fifo_straggler_dilemma (1952f, stable=[910, 1659]) ───────
export const windowedFifoDilemma: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Windowed FIFO 长尾拖尾两难 · The Straggler Bind',
    '极少数超长尾轨迹卡死队首：死等则准入窒息，放任则离策略陈旧度飙升',
    'WINDOWED FIFO · DILEMMA',
    a0,
    P.coral,
  );

  const fifoOn = Math.max(a0 * 0.5, ramp(f, 204, 34));
  const fastDone = ramp(f, 504, 150);
  const stragOn = Math.max(a0 * 0.35, ramp(f, 708, 42));
  const waitOn = Math.max(a0 * 0.25, ramp(f, 942, 38));
  const starveOn = ramp(f, 1224, 38);
  const asyncOn = Math.max(a0 * 0.25, ramp(f, 1452, 38));
  const staleGrow = ramp(f, 1520, 240);

  // ── UPPER APPARATUS: Windowed FIFO Conveyor (y=154..472) ──
  // Left Admission Queue (x=96..350)
  glassPanel(g, [96, 178, 254, 286], P.blue, fifoOn, {fillA: 0.22, line: P.blue, st: 1.8, glow: 0});
  ink(g, 'Prompt Queue', 223, 210, 22, fifoOn, P.white, 'center', 'anchor', 700);
  ink(g, '待准入新任务', 223, 238, 20, fifoOn * 0.85, P.gloss);
  for (let i = 0; i < 4; i++) {
    const py = 264 + i * 44;
    glassPanel(g, [120, py, 206, 34], P.orange, fifoOn * Math.max(0.35, starveOn), {
      fillA: 0.3,
      line: P.orange,
      st: 1.4,
      glow: 6 * starveOn,
      main: false,
    });
    mono(g, `Prompt P${901 + i}`, 223, py + 17, 20, fifoOn * Math.max(0.45, starveOn), P.white);
  }

  // Head-of-Line Barrier Gate (x=366)
  g.line([366, 174, 366, 468], P.coral, 4, Math.max(fifoOn * 0.35, starveOn), false, false, false, 14 * starveOn);

  // Active Windowed FIFO Frame (x=384..1612, y=164..472)
  glassPanel(g, [384, 164, 1228, 308], P.cyan, fifoOn, {fillA: 0.14, line: P.cyan, st: 2.2, glow: 6 * fifoOn});
  ink(g, 'Windowed FIFO Active Rollout Window · 滑动窗口采样队列', 998, 194, 23, fifoOn, P.white, 'center', 'anchor', 700);

  // Lane 0 (HEAD OF WINDOW): Massive Deep-Red Straggler blocking advancement!
  const stragW = mix(240, 1080, lin(f, 340, 1100));
  glassBar(g, [412, 222, stragW, 48], P.coral, stragOn, {
    label: 'HEAD STRAGGLER · 超长尾轨迹（卡死窗口前沿）',
    fillA: 0.44,
    glow: 14 * stragOn,
    size: 21,
  });

  // Lanes 1–4: Short & Medium Trajectories finishing rapidly!
  const shortLens = [380, 520, 310, 460];
  shortLens.forEach((len, i) => {
    const ly = 282 + i * 44;
    const prog = clamp(fastDone * (1.28 - i * 0.1));
    const done = clamp((prog - 0.82) / 0.18);
    // Smooth cross-fade cyan -> green as each short trajectory completes.
    glassBar(g, [412, ly, len * prog, 34], P.cyan, fifoOn * (1 - done), {fillA: 0.36, glow: 0, main: false});
    glassBar(g, [412, ly, len * prog, 34], P.green, fifoOn * done, {fillA: 0.4, glow: 6 * done, main: false});
    if (done > 0.2) {
      check(g, 412 + len + 24, ly + 17, 15, P.green, done * fifoOn);
      ink(g, 'Done · 完工', 412 + len + 54, ly + 17, 20, done * fifoOn, P.green, 'left');
    }
  });

  // Right Completed Sink (x=1642..1824)
  glassPanel(g, [1642, 178, 182, 286], P.green, Math.max(fifoOn * 0.4, fastDone), {fillA: 0.24, line: P.green, st: 1.8});
  ink(g, '99% Done', 1733, 288, 26, Math.max(fifoOn * 0.4, fastDone), P.green, 'center', 'number', 700);
  ink(g, '短中程迅速完工', 1733, 330, 20, Math.max(fifoOn * 0.4, fastDone), P.white);
  ink(g, 'Waiting on Head', 1733, 386, 20, stragOn, P.coral);

  // ── LOWER SPLIT DOUBLE-BIND (y=518..840) ──
  // Left Card: Wait Synchronously -> GPU Idle & Admission Starved (x=96..900)
  glassPanel(g, [96, 518, 804, 322], P.orange, waitOn, {fillA: 0.26, line: P.orange, st: 2.2, glow: 10 * waitOn});
  ink(g, 'Bind A: Synchronous Wait · 同步死等拖尾', 498, 558, 25, waitOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Training GPUs Sit Idle · 训练卡大面积空转', 498, 600, 21, waitOn * 0.92, P.orange);

  // GPU Utilization collapse meter inside Left Card (y=638..696).
  const gpuActiveCells = mix(15, 2.2, ramp(f, 1080, 120));
  intervals(g, [152, 636, 692, 54], 16, waitOn, {
    c1: P.axis,
    c2: P.bg,
    hi1: P.orange,
    hi2: P.coral,
    lit: (i) => clamp(gpuActiveCells - i),
    glow: 8,
  });
  ink(g, 'GPU Util Drops · 算力空转', 152, 720, 20, waitOn * 0.88, P.gloss, 'left');
  ink(g, 'Head Stalled · 队首窒息', 844, 720, 20, Math.max(waitOn * 0.4, starveOn), P.coral, 'right', 'anchor', 700);

  glassPanel(g, [152, 754, 692, 58], P.coral, Math.max(waitOn * 0.35, starveOn), {
    fillA: 0.3,
    line: P.coral,
    st: 1.6,
    glow: 6 * starveOn,
    main: false,
  });
  ink(g, 'Prompt Admission Starved · 新任务无法入窗', 498, 783, 22, Math.max(waitOn * 0.4, starveOn), P.white, 'center', 'anchor', 700);

  // Center tension connector (x=960, y=678, well inside 120px gutter x=900..1020).
  ink(g, '⇄', 960, 660, 44, Math.max(waitOn * 0.4, asyncOn), P.gold, 'center', 'anchor', 700);
  ink(g, '两难死结', 960, 710, 22, Math.max(waitOn * 0.4, asyncOn), P.gold);

  // Right Card: Pure Async Drift -> Off-Policy Staleness Skyrockets (x=1020..1824)
  glassPanel(g, [1020, 518, 804, 322], P.coral, asyncOn, {fillA: 0.26, line: P.coral, st: 2.2, glow: 10 * asyncOn});
  ink(g, 'Bind B: Pure Async Drift · 纯异步放任跨步', 1422, 558, 25, asyncOn, P.white, 'center', 'anchor', 700);

  // Rising staleness curve + LaTeX formula Δv = v_train - v_rollout (write finishes at 1568 < stableFrame 1659!).
  const sx0 = 1084;
  const sw = 340;
  const sy0 = 758;
  const sy1 = 620;
  g.line([sx0, sy0, sx0 + sw, sy0], P.axis, 1.6, asyncOn, true);
  g.line([sx0, sy0, sx0, sy1 - 10], P.axis, 1.6, asyncOn, true);
  const staleCurve: XY[] = Array.from({length: 33}, (_, i) => {
    const u = i / 32;
    return [sx0 + sw * u, sy0 - (sy0 - sy1) * u * u];
  });
  g.poly([[sx0, sy0], ...trace(staleCurve, Math.max(0.2, staleGrow)), [sx0 + sw * Math.max(0.2, staleGrow), sy0]], {
    fill: P.coral,
    fill2: P.bg,
    a: asyncOn * 0.34,
    line: P.coral,
    st: 0,
    main: false,
  });
  g.path(trace(staleCurve, Math.max(0.2, staleGrow)), P.coral, 3.6, asyncOn, false, false, 10 * asyncOn);
  ink(g, 'Gradient Steps →', sx0 + sw / 2, sy0 + 28, 20, asyncOn * 0.85, P.gloss);

  // Right-side formula & diagnosis inside Card B (zero curve overlap!).
  tex(g, '\\Delta v = v_{\\text{train}} - v_{\\text{rollout}}', 1620, 650, 26, {
    a: asyncOn,
    color: P.coral,
    write: ramp(f, 1520, 48),
    glow: 6 * asyncOn,
  });
  ink(g, 'Off-Policy Staleness Skyrockets', 1620, 712, 21, asyncOn, P.white, 'center', 'anchor', 700);
  ink(g, '陈旧样本污染策略梯度', 1620, 750, 20, asyncOn * 0.9, P.coral);
};

// ── 4.8 · fast_lane_semi_async_megaengine (2144f, stable=[1006, 1822]) ──────
export const fastLaneSemiAsync: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Fast MegaEngine 半异步快车道 · Semi-Async Fast Lane',
    '利用训练扩展边际递减划出极小快车道：P90 陈旧度直降 37% · P99 直降 68%',
    'FAST MEGAENGINE · §6.4',
    a0,
    P.gold,
  );

  const curveOn = Math.max(a0 * 0.45, ramp(f, 114, 38));
  const sliceOn = ramp(f, 246, 40);
  const laneOn = Math.max(a0 * 0.4, ramp(f, 564, 38));
  const migOn = ramp(f, 924, 42);
  const tagOn = ramp(f, 1362, 36);
  const p90On = Math.max(a0 * 0.25, ramp(f, 1692, 42));
  const p99On = Math.max(a0 * 0.25, ramp(f, 1890, 42));
  const zeroLossOn = ramp(f, 2010, 34);

  // ── UPPER-LEFT: Trainer Diminishing Scaling Curve (x=96..920, y=150..526) ──
  glassPanel(g, [96, 150, 824, 376], P.purple, curveOn, {fillA: 0.2, line: P.purple, st: 2, glow: 6 * curveOn});
  ink(g, 'Trainer Scaling Curve · 训练节点边际收益递减', 508, 188, 24, curveOn, P.white, 'center', 'anchor', 700);

  const cx0 = 166;
  const cx1 = 860;
  const cy0 = 464;
  const cy1 = 236;
  const cw = cx1 - cx0;
  const ch = cy0 - cy1;

  g.line([cx0, cy0, cx1 + 12, cy0], P.white, 1.8, curveOn, true);
  g.line([cx0, cy0, cx0, cy1 - 12], P.white, 1.8, curveOn, true);
  ink(g, 'Step Speed', cx0 + 10, cy1 - 16, 20, curveOn * 0.88, P.gloss, 'left');
  ink(g, 'Trainer Nodes · 训练节点规模 →', (cx0 + cx1) / 2, cy0 + 34, 20, curveOn * 0.88, P.gloss);

  const scaleFn = (u: number) => (1 - Math.exp(-4.2 * u)) / (1 - Math.exp(-4.2));
  const scalePts: XY[] = Array.from({length: 49}, (_, i) => {
    const u = i / 48;
    return [cx0 + cw * u, cy0 - ch * scaleFn(u)];
  });
  g.path(trace(scalePts, Math.max(0.25, curveOn)), P.purple, 3.8, curveOn, true, false, 10 * curveOn);

  // Carved-off right slice (u ∈ [0.84, 1.0]) highlighted in P.gold!
  const uCut = 0.84;
  const xCut = cx0 + cw * uCut;
  const yCut = cy0 - ch * scaleFn(uCut);
  const yFull = cy0 - ch * scaleFn(1);

  if (sliceOn > 0.01) {
    g.gradRect([xCut, cy1, cx1 - xCut, cy0 - cy1], P.gold, P.bg, {
      dir: 'y',
      line: P.gold,
      st: 1.8,
      a: 0.34 * sliceOn,
      glow: 8 * sliceOn,
      main: false,
    });
    g.dot(xCut, yCut, 8, P.gold, sliceOn, false, 10);
    g.dot(cx1, yFull, 7, P.white, sliceOn);
    // Horizontal reference showing negligible step-time loss.
    g.line([cx0, yCut, xCut, yCut], P.gold, 1.4, sliceOn * 0.65, false, false, true);
    ink(g, 'Small Slice → Fast Lane', xCut - 14, cy1 + 42, 21, sliceOn, P.gold, 'right', 'anchor', 700);
    ink(g, 'Barely Slows Step · 步长几乎无损', xCut - 14, cy1 + 76, 20, sliceOn * 0.92, P.white, 'right');
  }

  // ── UPPER-RIGHT: Semi-Async Fast MegaEngine Pipeline (x=976..1824, y=150..526) ──
  glassPanel(g, [976, 150, 848, 376], P.gold, laneOn, {fillA: 0.18, line: P.gold, st: 2, glow: 8 * laneOn});
  ink(g, 'Semi-Async Overlap · 零重填 KV 直迁冲线', 1400, 188, 24, laneOn, P.white, 'center', 'anchor', 700);

  // Main Trainer track running in parallel (y=224..304).
  glassBar(g, [1014, 224, 772, 76], P.purple, laneOn, {
    label: 'Trainer Pool · 主训练池持续梯度更新',
    size: 22,
    fillA: 0.38,
    glow: 8 * laneOn,
  });

  // Fast MegaEngine lane directly beneath (y=330..418).
  glassBar(g, [1186, 330, 600, 84], P.gold, Math.max(laneOn * 0.45, migOn), {
    label: 'Fast MegaEngine · Top-K 长尾快车道',
    sub: 'Direct KV Migration · 0 Reprefill',
    size: 22,
    subSize: 20,
    fillA: 0.42,
    glow: 12 * migOn,
  });

  // Top-K long tail KV migration packet arrow entering Fast MegaEngine from left.
  glassPanel(g, [1014, 336, 122, 72], P.cyan, Math.max(laneOn * 0.45, migOn), {
    fillA: 0.34,
    line: P.cyan,
    st: 1.8,
    main: false,
  });
  ink(g, 'Top-K', 1075, 362, 20, Math.max(laneOn * 0.45, migOn), P.white, 'center', 'anchor', 700);
  ink(g, 'Live KV', 1075, 388, 20, Math.max(laneOn * 0.45, migOn), P.lightCyan);

  const migPath: XY[] = [
    [1136, 372],
    [1186, 372],
  ];
  g.line([1136, 372, 1186, 372], P.gold, 3, Math.max(laneOn * 0.4, migOn), true, false, false, 10);
  packet(g, migPath, cycle(f, 44, 0), P.white, migOn, 5);

  // Per-segment policy version & behavior log-prob tag strip (y=440..502).
  if (tagOn > 0.01) {
    glassPanel(g, [1014, 440, 772, 62], P.lightCyan, tagOn, {fillA: 0.22, line: P.lightCyan, st: 1.5, main: false});
    ink(g, 'Per-Segment Tag · 分段记录:', 1044, 471, 21, tagOn, P.white, 'left', 'anchor', 700);
    // write finishes at 1420+48 = 1468 (well before stableFrame 1822!).
    tex(g, '(v_{s},\\; \\log \\pi_{\\text{beh}})', 1356, 471, 25, {
      a: tagOn,
      color: P.gold,
      align: 'left',
      write: ramp(f, 1420, 48),
    });
    ink(g, 'Exact Off-Policy Correction', 1762, 471, 20, tagOn * 0.88, P.lightCyan, 'right');
  }

  // ── LOWER HERO GAUGES: -37% P90 & -68% P99 Off-Policy Staleness (y=560..842) ──
  const gauges = [
    {
      x: 96,
      w: 836,
      a: p90On,
      shrink: ramp(f, 1740, 96),
      remain: 0.63,
      pct: '-37%',
      title: 'P90 Off-Policy Staleness · P90 陈旧度',
      c: P.cyan,
    },
    {
      x: 988,
      w: 836,
      a: p99On,
      shrink: ramp(f, 1920, 96),
      remain: 0.32,
      pct: '-68%',
      title: 'P99 Off-Policy Staleness · P99 陈旧度',
      c: P.green,
    },
  ] as const;

  gauges.forEach((gm) => {
    const gy = 562;
    const gh = 212;
    glassPanel(g, [gm.x, gy, gm.w, gh], gm.c, gm.a, {fillA: 0.22, line: gm.c, st: 2.2, glow: 10 * gm.a});
    ink(g, gm.title, gm.x + 34, gy + 38, 24, gm.a, P.white, 'left', 'anchor', 700);

    // Big glowing percentage drop on top-right of gauge card.
    ink(g, gm.pct, gm.x + gm.w - 36, gy + 44, 44, gm.a, P.green, 'right', 'number', 700);

    // Baseline ghost bar (100% before) vs Shrunk active bar (after Fast MegaEngine).
    const bx = gm.x + 36;
    const by = gy + 92;
    const bwFull = gm.w - 72;
    const bh = 54;
    g.rect([bx, by, bwFull, bh], P.coral, 1.8, gm.a * 0.65, false, true);
    ink(g, 'Baseline 100%', bx + bwFull - 14, by + 27, 20, gm.a * 0.72, P.coral, 'right');

    const curFrac = mix(1.0, gm.remain, gm.shrink);
    const curW = bwFull * curFrac;
    glassBar(g, [bx, by, curW, bh], gm.c, gm.a, {
      fillA: 0.44,
      glow: 12 * gm.a,
      size: 21,
    });
    ink(g, `Fast Lane · ${Math.round(gm.remain * 100)}%`, bx + curW / 2, by + bh / 2, 21, gm.a * clamp((gm.shrink - 0.3) / 0.35), P.white, 'center', 'anchor', 700);

    ink(g, 'Staleness Slashed · 离策略陈旧度大幅收敛', gm.x + 36, gy + 178, 20, gm.a * 0.88, P.gloss, 'left');
  });

  // Zero throughput loss pill cleanly centered below gauges (y=792..846, <= 890).
  if (zeroLossOn > 0.01) {
    glassPanel(g, [676, 792, 568, 52], P.green, zeroLossOn, {
      fillA: 0.34,
      line: P.green,
      st: 2,
      glow: 12 * zeroLossOn,
      main: false,
    });
    check(g, 722, 818, 18, P.green, zeroLossOn);
    ink(g, '0 Throughput Loss · 采样与训练吞吐零损失', 976, 818, 23, zeroLossOn, P.white, 'center', 'anchor', 700);
  }
};
