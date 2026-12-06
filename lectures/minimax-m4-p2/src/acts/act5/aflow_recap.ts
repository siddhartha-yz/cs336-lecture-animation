// Act 5.9–5.12: AFlow Zero-Intrusion Gateway, AFlow 3-Tier Architecture (3D), Forge Full-Stack Recap (3D), Infra -> Benchmarks Bridge.
import {drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  arc,
  check,
  clamp,
  col,
  glassBox,
  hPath,
  header,
  ink,
  intervals,
  lin,
  mix,
  pill,
  ramp,
  stream,
  tex,
} from './kit';

// ── 5.9 · AFlow Zero-Intrusion Inference Gateway ────────────────────────────
export function aflowZeroIntrusionGateway(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const gwA = ramp(f, 570, 36);
  const bindA = ramp(f, 940, 34);
  const logpWrite = ramp(f, 1010, 44);
  const untouchA = ramp(f, 1265, 34);
  const injA = ramp(f, 1465, 34);
  const mainA = ramp(f, 1810, 32);
  const compA = ramp(f, 1925, 32);
  const auxA = ramp(f, 2035, 32);
  const maskA = ramp(f, 2150, 34);

  header(g, 'AFlow · Zero-Intrusion Inference Gateway', '模型边界零侵入截流与选择性梯度掩码', skel);

  // ── Left Column: Unmodified External Black-Box Harnesses (x = 135..495, y = 132..768) ──
  glassBox(g, [135, 132, 360, 636], P.cyan, skel * 0.9, {fillA: 0.14, st: 1.7});
  ink(g, 'External Agent Harnesses', 315, 168, 23, skel, P.white, 'center', 'anchor', 700);
  ink(g, '黑盒外部框架（零源码改造）', 315, 200, 20, skel, P.gloss);

  const harnesses: readonly [string, string][] = [
    ['Claude Code', P.cyan],
    ['Codex', P.lightCyan],
    ['OpenCode', P.purple],
    ['MiniMax Code', P.gold],
  ];
  harnesses.forEach(([name, c], i) => {
    const hy = 234 + i * 102;
    const ha = Math.max(skel * 0.55, ramp(f, 140 + i * 35, 28));
    pill(g, [168, hy, 294, 80], c, name, ha, {sub: 'Black-Box Client', size: 22, subSize: 20, fillA: 0.34});
    // Outgoing request stream into Gateway
    const p = hPath([462, hy + 40], [565, mix(310, 610, i / 3)], 20);
    g.path(p, c, 2.4, Math.max(skel * 0.3, gwA) * 0.85, true);
    stream(g, f, 600 + i * 24, p, 58, 2, c, gwA, 5);
  });

  // Zero-source-edit emerald seal at bottom of left column
  glassBox(g, [168, 656, 294, 84], P.green, Math.max(skel * 0.3, untouchA), {fillA: 0.28, glow: 8 * untouchA, st: 1.9});
  check(g, 202, 686, 15, P.green, untouchA);
  ink(g, '0 Source Edits', 330, 686, 22, Math.max(skel * 0.3, untouchA), P.green, 'center', 'anchor', 700);
  ink(g, '源码一字不改 · 免分叉', 315, 720, 20, Math.max(skel * 0.3, untouchA), P.white);

  // ── Center Translucent Gold Bridge: OpenAI / Anthropic-Compatible Gateway (x = 565..1125) ──
  const ga = Math.max(skel * 0.45, gwA);
  glassBox(g, [565, 132, 560, 636], P.gold, ga, {fillA: 0.18, glow: 12 * gwA, st: 2.2});
  ink(g, 'Inference Gateway', 845, 168, 26, ga, P.gold, 'center', 'anchor', 700);
  ink(g, 'OpenAI / Anthropic-Compatible · 模型边界截流桥', 845, 202, 20, ga, P.white);

  // Telemetry binding cards inside Gateway
  const ba = Math.max(ga * 0.45, bindA);
  pill(g, [598, 238, 494, 84], P.cyan, 'Exact Token IDs Binding', ba, {
    sub: '精确绑定输入与生成词元序列',
    size: 21,
    subSize: 20,
    fillA: 0.32,
    glow: 6 * bindA,
  });

  glassBox(g, [598, 342, 494, 108], P.lightCyan, ba, {fillA: 0.3, glow: 6 * bindA, st: 1.7});
  ink(g, 'Behavior Log-Probabilities', 845, 372, 21, ba, P.lightCyan, 'center', 'anchor', 700);
  tex(g, `${col(P.gold, '\\log \\pi_{\\text{old}}(a_{t} \\mid s_{t})')}`, 845, 418, 28, {
    a: bindA,
    write: logpWrite,
    glow: 6 * logpWrite,
  });

  pill(g, [598, 470, 494, 84], P.green, 'Trajectory Metadata Binding', ba, {
    sub: '自动关联轨迹状态与回合上下文',
    size: 21,
    subSize: 20,
    fillA: 0.3,
  });

  // Transparent injection strip at lower section of Gateway
  pill(g, [598, 578, 494, 162], P.purple, 'Transparent Parameter Injection', Math.max(ga * 0.35, injA), {
    sub: 'Sampling Params · Token Budgets · Session IDs',
    size: 21,
    subSize: 20,
    fillA: 0.3,
    glow: 6 * injA,
  });
  ink(g, '透明注入采样参数、预算上限与会话标识', 845, 712, 20, injA, P.gloss);

  // ── Right Column: 3-Track Request Classifier -> Selective Gradient Masking (x = 1205..1785) ──
  const ra = Math.max(skel * 0.3, mainA);
  glassBox(g, [1205, 132, 580, 636], P.green, ra, {fillA: 0.14, glow: 6 * maskA, st: 1.8});
  ink(g, 'Request Classifier & Gradient Mask', 1495, 168, 23, ra, P.white, 'center', 'anchor', 700);
  ink(g, '自动打标分流与选择性梯度掩码', 1495, 200, 20, ra, P.gloss);

  const tracks: readonly [string, string, string, string, number, number][] = [
    ['Main Dialogue Turns', '主对话推理回合', 'Mask = 1 · Train', P.green, 248, mainA],
    ['Context Compactions', '上下文压缩整理', 'Selective Mask', P.gold, 422, compA],
    ['Auxiliary Utility Calls', '辅助工具调用', 'Mask = 0 · Ignored', P.coral, 596, auxA],
  ];
  tracks.forEach(([en, zh, badge, c, ty, ta], i) => {
    const a = Math.max(skel * 0.25, ta);
    const lane = hPath([1125, mix(330, 610, i / 2)], [1238, ty + 62], 22);
    g.path(lane, c, 3.0, a, true, i === 2, 6 * ta);
    stream(g, f, 1820 + i * 95, lane, 52, 2, c, ta, 5.5);

    glassBox(g, [1242, ty, 510, 128], c, a, {fillA: 0.28, glow: 8 * ta, st: 1.8, dashed: i === 2});
    ink(g, en, 1268, ty + 34, 22, a, P.white, 'left', 'anchor', 700);
    ink(g, zh, 1268, ty + 68, 20, a, P.gloss, 'left');
    pill(g, [1268, ty + 84, 250, 34], c, badge, a, {size: 20, fillA: 0.42});
  });

  // Bottom Summary Bar (y = 788..846)
  pill(g, [135, 788, 1650, 56], P.gold, 'Gateway-Level Decoupling · Exact Token/Log-Prob Alignment Across Any External Harness', Math.max(gwA * 0.5, maskA), {
    size: 21,
    fillA: 0.26,
    glow: 6 * maskA,
  });
}

// ── 5.10 · AFlow Three-Tier Architecture (Cinema v3 3D Translucent Stack) ───
export function aflowThreeTierArchitecture(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const t1A = ramp(f, 204, 36);
  const t2A = ramp(f, 700, 36);
  const agentA = ramp(f, 875, 34);
  const servA = ramp(f, 1380, 34);
  const t3A = ramp(f, 1720, 36);
  const topoA = ramp(f, 2030, 34);

  header(g, 'AFlow · Three-Tier Decoupled Architecture', '声明式任务表示 · 双原语抽象 · 有状态运行时', skel);

  // ── Left Cinema v3 3D Perspective Translucent Tier Stack (x = 135..745) ────
  const yaw = mix(-0.68, -0.52, lin(f, 0, 2273));
  const cam = makeCam3D({yaw, pitch: 0.38, cx: 445, cy: 486, scale: 760, dist: 5.8});

  // Subtle 3D floor grid beneath the stack
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: -1.55,
    stepX: 0.58,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: skel * 0.28,
    borderAlpha: skel * 0.55,
  });

  // Painter-sorted 3 stacked translucent glass decks (z = -1.1, 0.0, +1.1)
  const decks = [
    {z: -1.1, c1: P.cyan, c2: P.blue, wire: P.cyan, a: Math.max(skel * 0.4, t1A)},
    {z: 0.0, c1: P.gold, c2: P.orange, wire: P.gold, a: Math.max(skel * 0.35, t2A)},
    {z: 1.1, c1: P.green, c2: P.cyan, wire: P.green, a: Math.max(skel * 0.3, t3A)},
  ];
  drawSurfaces3D(
    g,
    cam,
    decks.map(d => ({
      fn: (u: number, v: number): Vec3 => [u, v, d.z],
      uRange: [-1.2, 1.2] as const,
      vRange: [-1.2, 1.2] as const,
      opts: {
        nu: 6,
        nv: 6,
        color: d.c1,
        color2: d.c2,
        wireColor: d.wire,
        wireSt: 0.9,
        a: d.a * 0.52,
        yMaxScreen: 860,
      },
    })),
  );

  // 4 glowing vertical 3D data pillars linking Tier 1 -> Tier 2 -> Tier 3
  const corners: readonly [number, number][] = [
    [-0.95, -0.95],
    [0.95, -0.95],
    [0.95, 0.95],
    [-0.95, 0.95],
  ];
  corners.forEach(([cx3, cy3]) => {
    drawCurve3D(
      g,
      cam,
      [
        [cx3, cy3, -1.1],
        [cx3, cy3, 0.0],
        [cx3, cy3, 1.1],
      ],
      P.lightCyan,
      {st: 2.0, a: skel * 0.7, dashed: true, glow: 4},
    );
  });

  // Crisp labels anchored to the front edge of each 3D deck
  const deckLabels: readonly [string, number, string, number][] = [
    ['Tier 3 · Runtime', 1.1, P.green, Math.max(skel * 0.45, t3A)],
    ['Tier 2 · Abstraction', 0.0, P.gold, Math.max(skel * 0.45, t2A)],
    ['Tier 1 · Task Spec', -1.1, P.cyan, Math.max(skel * 0.5, t1A)],
  ];
  deckLabels.forEach(([lbl, z, c, a]) => {
    const pr = cam.project([0, -1.25, z]);
    if (pr.visible) {
      ink(g, lbl, pr.x, pr.y + 8, 22, a, c, 'center', 'anchor', 700);
    }
  });

  // ── Right Structural Detail Cards (x = 790..1785) ──────────────────────────
  // Connector beams from 3D stack right edge -> Right tier panels
  const connTargets: readonly [number, number, string, number][] = [
    [1.1, 228, P.green, Math.max(skel * 0.3, t3A)],
    [0.0, 474, P.gold, Math.max(skel * 0.35, t2A)],
    [-1.1, 728, P.cyan, Math.max(skel * 0.4, t1A)],
  ];
  connTargets.forEach(([z, ty, c, a], i) => {
    const pr = cam.project([1.2, 0.2, z]);
    if (pr.visible) {
      const p = hPath([pr.x, pr.y], [790, ty], 20);
      g.path(p, c, 2.6, a * 0.9, true, false, 6 * a);
      stream(g, f, 300 + i * 450, p, 52, 2, c, a, 5.5);
    }
  });

  // Tier 3: Runtime (top right, y = 128..330)
  const a3 = Math.max(skel * 0.32, t3A);
  glassBox(g, [790, 128, 995, 202], P.green, a3, {fillA: 0.16, glow: 8 * t3A, st: 1.9});
  ink(g, 'Tier 3 · Multi-Worker Stateful Runtime', 822, 162, 24, a3, P.green, 'left', 'anchor', 700);
  ink(g, '高并发有状态协同运行时', 1754, 162, 20, a3, P.gloss, 'right');
  pill(g, [822, 198, 452, 108], P.cyan, '1,000s Isolated Long-Horizon Sessions', a3, {
    sub: '数千隔离长程有状态会话并行调度',
    size: 20,
    subSize: 20,
    fillA: 0.3,
  });
  pill(g, [1298, 198, 456, 108], P.green, 'Dual-Agent & Multi-Worker Topologies', Math.max(a3 * 0.6, topoA), {
    sub: '双智能体与多工位协同拓扑',
    size: 20,
    subSize: 20,
    fillA: 0.32,
    glow: 8 * topoA,
  });

  // Tier 2: Abstraction (middle right, y = 358..592)
  const a2 = Math.max(skel * 0.38, t2A);
  glassBox(g, [790, 358, 995, 234], P.gold, a2, {fillA: 0.16, glow: 8 * t2A, st: 1.9});
  ink(g, 'Tier 2 · Agent & Service Abstraction', 822, 392, 24, a2, P.gold, 'left', 'anchor', 700);
  ink(g, '智能体与环境服务双原语抽象', 1754, 392, 20, a2, P.gloss, 'right');

  // Agent Primitive sub-box
  glassBox(g, [822, 424, 480, 146], P.cyan, Math.max(a2 * 0.6, agentA), {fillA: 0.24, glow: 6 * agentA, st: 1.6});
  ink(g, 'Agent Primitive · 智能体原语', 1062, 454, 21, Math.max(a2 * 0.6, agentA), P.cyan, 'center', 'anchor', 700);
  ink(g, 'White-Box Policies + 4 External Harnesses', 1062, 492, 20, Math.max(a2 * 0.6, agentA), P.white);
  ink(g, 'Claude Code · Codex · OpenCode · MiniMax Code', 1062, 534, 20, agentA, P.lightCyan);

  // Service Primitive sub-box
  glassBox(g, [1324, 424, 430, 146], P.purple, Math.max(a2 * 0.5, servA), {fillA: 0.24, glow: 6 * servA, st: 1.6});
  ink(g, 'Service Primitive · 服务原语', 1539, 454, 21, Math.max(a2 * 0.5, servA), P.purple, 'center', 'anchor', 700);
  ink(g, 'Sandboxes · Redis Caches', 1539, 492, 20, Math.max(a2 * 0.5, servA), P.white);
  ink(g, 'Composite Reward Evaluators · 复合奖励', 1539, 534, 20, servA, P.gloss);

  // Tier 1: Declarative Task Representation (bottom right, y = 620..836)
  const a1 = Math.max(skel * 0.45, t1A);
  glassBox(g, [790, 620, 995, 216], P.cyan, a1, {fillA: 0.16, glow: 8 * t1A, st: 1.9});
  ink(g, 'Tier 1 · Declarative Task Representation', 822, 656, 24, a1, P.cyan, 'left', 'anchor', 700);
  ink(g, '声明式数据层原生通吃三大任务规范', 1754, 656, 20, a1, P.gloss, 'right');

  const specs: readonly [string, string, string][] = [
    ['AFlow Format', '原生智能体任务流', P.cyan],
    ['Harbor Format', '容器化评测规范', P.lightCyan],
    ['Uni-Agent Format', '统一多框架接口', P.gold],
  ];
  specs.forEach(([en, zh, c], i) => {
    const sx = 822 + i * 318;
    pill(g, [sx, 696, 296, 112], c, en, a1, {sub: zh, size: 22, subSize: 20, fillA: 0.32, glow: 6 * t1A});
  });
}

// ── 5.11 · Forge + AFlow Full-Stack Interlocking Recap (3D Core Hub) ────────
export function forgeFullStackRecap(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);

  // Cloud STT beat envelopes for all 8 subsystems
  const bEpd = ramp(f, 300, 34);
  const bMega = ramp(f, 775, 34);
  const bDelta = ramp(f, 1015, 34);
  const bTree = ramp(f, 1300, 32);
  const bEplb = ramp(f, 1385, 32);
  const bRar = ramp(f, 1460, 32);
  const bVit = ramp(f, 1585, 32);
  const bRec = ramp(f, 1875, 34);

  header(g, 'Forge + AFlow · Complete Interlocking Stack', '全栈精密啮合：异构集群化为持续 RL 引擎', skel);

  // ── Center Cinema v3 3D Perspective Orbital Reactor (cx = 960, cy = 468) ───
  const yaw = mix(-0.78, -0.34, lin(f, 0, 2172));
  const cam = makeCam3D({yaw, pitch: 0.44, cx: 960, cy: 472, scale: 620, dist: 5.5});

  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-2.1, 2.1],
    z: -0.75,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: skel * 0.25,
    borderAlpha: skel * 0.5,
  });

  // Two concentric 3D orbital energy rings around central reactor
  const ringPts = (rad: number, z: number): Vec3[] =>
    Array.from({length: 49}, (_, i) => {
      const q = (i / 48) * 2 * Math.PI;
      return [rad * Math.cos(q), rad * Math.sin(q), z] as Vec3;
    });
  drawCurve3D(g, cam, ringPts(1.85, -0.35), P.cyan, {st: 2.2, a: skel * 0.72, glow: 8});
  drawCurve3D(g, cam, ringPts(1.35, 0.35), P.gold, {st: 2.4, a: skel * 0.85, glow: 10});

  // Central Reactor Core Glass Emblem
  glassBox(g, [715, 358, 490, 218], P.gold, skel, {fillA: 0.24, glow: 14 * Math.max(0.5, bRec), st: 2.3});
  ink(g, 'Forge × AFlow', 960, 412, 38, skel, P.gold, 'center', 'anchor', 700);
  ink(g, 'Unified Post-Training Engine', 960, 464, 23, skel, P.white, 'center', 'anchor', 700);
  ink(g, '异构集群全天候强化学习底座', 960, 504, 21, skel, P.gloss);
  ink(g, '8 Interlocking Subsystems', 960, 544, 20, skel, P.cyan, 'center', 'number', 700);

  // ── 8 Interlocking Subsystem Cards (4 Left, 4 Right) ───────────────────────
  type SubSpec = readonly [string, string, string, number, number];
  const leftSubs: readonly SubSpec[] = [
    ['Predictive EPD Hot-Switch', '+51% Rollout · 5 s Forecast', P.cyan, 124, bEpd],
    ['Delta Expert Hot-Switch', '1–10% Diffs · < 10 s Sync', P.gold, 304, bDelta],
    ['Rollout-Driven EPLB', '~15% Train · +18% Decode', P.green, 484, bEplb],
    ['Shared Vision Encoder', '+4.6% Multimodal · RDMA', P.orange, 664, bVit],
  ];
  const rightSubs: readonly SubSpec[] = [
    ['Fast MegaEngine', '-68% P99 Staleness', P.purple, 124, bMega],
    ['Tree-MSA & Main-Path Pack', '0× Prefix Copy · Exact Grad', P.lightCyan, 304, bTree],
    ['DSpark RAR Speculative', 'EAL Rescued to 4.4–4.6', P.green, 484, bRar],
    ['Tiered HBM Recovery', '~7 s Reclaim · Standby Swap', P.gold, 664, bRec],
  ];

  leftSubs.forEach(([title, stat, c, y, active], i) => {
    const a = Math.max(skel * 0.34, active);
    pill(g, [135, y, 445, 134], c, title, a, {
      sub: stat,
      size: 22,
      subSize: 21,
      subColor: c,
      fillA: mix(0.18, 0.38, active),
      glow: 10 * active,
    });
    const conduit = hPath([580, y + 67], [715, mix(392, 542, i / 3)], 22);
    g.path(conduit, c, 2.6, a * 0.9, true, false, 6 * active);
    stream(g, f, 320 + i * 320, conduit, 56, 2, c, active, 5.5);
  });

  rightSubs.forEach(([title, stat, c, y, active], i) => {
    const a = Math.max(skel * 0.34, active);
    pill(g, [1340, y, 445, 134], c, title, a, {
      sub: stat,
      size: 22,
      subSize: 21,
      subColor: c,
      fillA: mix(0.18, 0.38, active),
      glow: 10 * active,
    });
    const conduit = hPath([1340, y + 67], [1205, mix(392, 542, i / 3)], 22);
    g.path(conduit, c, 2.6, a * 0.9, true, false, 6 * active);
    stream(g, f, 780 + i * 280, conduit, 56, 2, c, active, 5.5);
  });

  // Bottom Continuous Scaling Ribbon (x = 635..1285, y = 716..816)
  pill(g, [635, 716, 650, 96], P.green, 'Heterogeneous Clusters → Continuous RL Engine', Math.max(skel * 0.35, bRec), {
    sub: '+51% 吞吐 · -68% 陈旧度 · ~7 s 秒级恢复',
    size: 22,
    subSize: 20,
    fillA: 0.3,
    glow: 10 * bRec,
  });
}

// ── 5.12 · End-to-End Post-Training Engine -> 30 Benchmarks Bridge ──────────
export function infraToBenchmarksBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const p1A = ramp(f, 200, 34);
  const p2A = ramp(f, 388, 34);
  const p3A = ramp(f, 680, 34);
  const p4A = ramp(f, 1008, 34);
  const coreA = ramp(f, 1180, 36);
  const bridgeA = ramp(f, 1380, 38);
  const benchA = ramp(f, 1510, 38);
  const peerA = ramp(f, 1765, 34);

  header(g, 'End-to-End Post-Training Engine → Act 6 Benchmarks', '全栈后训练成型，迈向 30 项标准基准大考', skel);

  // ── Left 4-Pillar Post-Training Stack (x = 135..635, y = 132..828) ─────────
  const pillars: readonly [string, string, string, number][] = [
    ['MSynth & Mill', 'Verifiable Task Synthesis · 可验证任务合成', P.cyan, p1A],
    ['28 Specialists · FP4 CISPO', 'Joint Efficiency Penalties · 联合效率惩罚', P.purple, p2A],
    ['Adaptive MOPD', 'Stabilized Muon · Staged Horizons', P.green, p3A],
    ['Forge + AFlow Infra', 'Full-Cluster Execution · 全集群底座', P.gold, p4A],
  ];

  pillars.forEach(([title, sub, c, pa], i) => {
    const py = 134 + i * 176;
    const a = Math.max(skel * 0.38, pa);
    pill(g, [135, py, 495, 146], c, title, a, {
      sub,
      size: 25,
      subSize: 20,
      fillA: mix(0.2, 0.4, pa),
      glow: 10 * pa,
    });
    // Converging energy conduit into Unified MiniMax-M4 core
    const beam = hPath([630, py + 73], [750, 480], 26);
    g.path(beam, c, 3.0, a * 0.9, true, false, 8 * pa);
    stream(g, f, 230 + i * 240, beam, 54, 2, c, pa, 6);
  });

  // ── Center Unified MiniMax-M4 Checkpoint Core (cx = 935, cy = 480) ─────────
  const ca = Math.max(skel * 0.45, coreA);
  const pulse = 0.88 + 0.12 * Math.sin(f * 0.07);
  g.path(arc(935, 480, 178, 0, 2 * Math.PI, 72), P.gold, 2.2, ca * 0.55, true, true, 8 * coreA);
  g.path(arc(935, 480, 152, 0, 2 * Math.PI, 72), P.cyan, 2.6, ca * 0.72, true, false, 10 * coreA);

  glassBox(g, [752, 366, 366, 228], P.gold, ca, {fillA: 0.28, glow: 16 * coreA * pulse, st: 2.4});
  ink(g, 'Unified', 935, 412, 24, ca, P.lightCyan, 'center', 'anchor', 700);
  ink(g, 'MiniMax-M4', 935, 466, 40, ca, P.gold, 'center', 'anchor', 700);
  ink(g, '2.74T / 66B · 1M Context', 935, 518, 21, ca, P.white, 'center', 'number', 700);
  ink(g, '统一通用多模态模型成型', 935, 558, 20, ca, P.gloss);

  // Golden energy bridge from Core -> Act 6 Benchmark Arena
  const bridgePath = hPath([1118, 480], [1222, 480], 18);
  g.path(bridgePath, P.gold, 4.4, Math.max(skel * 0.25, bridgeA), true, false, 12 * bridgeA);
  stream(g, f, 1390, bridgePath, 34, 2, P.gold, bridgeA, 7);

  // ── Right 30-Benchmark Evaluation Arena (x = 1225..1785, y = 132..828) ─────
  const ba = Math.max(skel * 0.3, bridgeA);
  glassBox(g, [1225, 132, 560, 696], P.gold, ba, {fillA: 0.14, glow: 10 * benchA, st: 2.0});
  ink(g, 'Act 6 · Empirical Showdown', 1505, 168, 23, ba, P.lightCyan, 'center', 'anchor', 700);

  // Big 30 Benchmarks Hero Header
  glassBox(g, [1258, 198, 494, 114], P.gold, Math.max(ba * 0.6, benchA), {fillA: 0.26, glow: 12 * benchA, st: 2.0});
  ink(g, '30', 1335, 256, 62, Math.max(ba * 0.6, benchA), P.gold, 'center', 'number', 700);
  ink(g, 'Standardized Benchmarks', 1405, 236, 24, Math.max(ba * 0.6, benchA), P.white, 'left', 'anchor', 700);
  ink(g, '跨越五大领域的 30 项标准基准大考', 1405, 276, 20, Math.max(ba * 0.6, benchA), P.gloss, 'left');

  // 5 Domain Tracks × 6 benchmark tiles = 30 glowing benchmarks!
  const domains: readonly [string, string][] = [
    ['Coding & Software Engineering', P.cyan],
    ['Agentic Search & Tool Use', P.green],
    ['Math & Deep Reasoning', P.purple],
    ['Multimodal & Vision Design', P.orange],
    ['Long-Context & General', P.gold],
  ];
  domains.forEach(([dom, c], i) => {
    const dy = 338 + i * 74;
    const da = Math.max(ba * 0.45, ramp(f, 1520 + i * 38, 30));
    ink(g, dom, 1262, dy, 20, da, P.white, 'left', 'anchor', 700);
    intervals(g, [1262, dy + 18, 486, 30], 6, da, {
      c1: P.blue,
      c2: c,
      hi1: c,
      hi2: P.white,
      base: 0.34,
      lit: j => benchA * clamp(ramp(f, 1540 + i * 34, 46) * 6 - j),
      glow: 8,
    });
  });

  // Bottom Showdown Badges: Open-Weight Peers vs Proprietary Frontier
  pill(g, [1258, 720, 236, 86], P.lightCyan, 'Open-Weight Peers', Math.max(ba * 0.4, peerA), {
    sub: '开源模型同台对决',
    size: 20,
    subSize: 20,
    fillA: 0.32,
  });
  pill(g, [1516, 720, 236, 86], P.coral, 'Proprietary Frontier', Math.max(ba * 0.4, peerA), {
    sub: '闭源前沿正面检验',
    size: 20,
    subSize: 20,
    fillA: 0.32,
    glow: 8 * peerA,
  });
}
