// Act 4.9–4.12: Unified Checkpoint Service (3D storage pyramid), Fig 23 >40 MOPD Experts Time-Multiplexing,
// Warm .paper() Card #2 (Fig 24a/b Blocking Mode + Delta-Based Hot-Switching), and Act 5 Co-Optimization Bridge.
import {drawCurve3D, drawSurfaces3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  P,
  check,
  clamp,
  cycle,
  fall,
  glassBar,
  glassPanel,
  hPath,
  header,
  ink,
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

const proj = (cam: Cam3D, p: Vec3): XY => {
  const q = cam.project(p);
  return [q.x, q.y];
};

// ── 4.9 · checkpoint_service_unified_plane (2213f, stable=[1042, 1881]) ─────
export const checkpointServicePlane: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Checkpoint Service 统一检查点控制平面',
    '三级分层存储（文件系统 / DRAM+SSD 池 / HBM）+ 内置跨框架权重格式实时转换',
    'CHECKPOINT SERVICE · §6.4',
    a0,
    P.purple,
  );

  // Beat-synced reveals.
  const probFs = ramp(f, 426, 36) * fall(f, 1020, 42);
  const probLayout = ramp(f, 690, 36) * fall(f, 1020, 42);
  const unifiedOn = Math.max(a0 * 0.28, ramp(f, 1026, 42));
  const tier3On = Math.max(a0 * 0.42, ramp(f, 1326, 34));
  const tier2On = Math.max(a0 * 0.36, ramp(f, 1386, 34));
  const tier1On = Math.max(a0 * 0.32, ramp(f, 1518, 34));
  const convOn = Math.max(unifiedOn * 0.35, ramp(f, 1650, 36));
  const flow1On = Math.max(unifiedOn * 0.3, ramp(f, 1848, 32));
  const flow2On = Math.max(unifiedOn * 0.3, ramp(f, 1884, 32));
  const flow3On = Math.max(unifiedOn * 0.3, ramp(f, 1962, 32));

  // ── LEFT HERO: 3D Perspective Storage Pyramid (x=96..988, y=156..838) ──
  glassPanel(g, [96, 154, 892, 686], P.blue, Math.max(a0 * 0.45, unifiedOn), {
    fillA: 0.14,
    line: P.blue,
    st: 2,
    glow: 4 * unifiedOn,
  });
  ink(g, 'Three-Tier Storage Pyramid · 三级分层存储协同', 542, 190, 24, Math.max(a0 * 0.6, unifiedOn), P.white, 'center', 'anchor', 700);

  const yaw = mix(-0.74, -0.46, lin(f, 0, b.row.frames));
  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 6.4,
    cx: 486,
    cy: 545,
    scale: 880,
    target: [0, 0, 1.0],
  });

  // Three floating painter-sorted translucent 3D strata (Filesystem -> DRAM+SSD -> HBM).
  drawSurfaces3D(g, cam, [
    {
      fn: (u, v): Vec3 => [u, v, 0.0],
      uRange: [-1.55, 1.55],
      vRange: [-1.25, 1.25],
      opts: {nu: 8, nv: 6, color: P.orange, wireColor: P.orange, wireSt: 0.9, a: 0.48 * tier3On, yMaxScreen: 830},
    },
    {
      fn: (u, v): Vec3 => [u, v, 1.05],
      uRange: [-1.18, 1.18],
      vRange: [-0.95, 0.95],
      opts: {nu: 7, nv: 5, color: P.blue, wireColor: P.cyan, wireSt: 0.9, a: 0.54 * tier2On, yMaxScreen: 830},
    },
    {
      fn: (u, v): Vec3 => [u, v, 2.1],
      uRange: [-0.82, 0.82],
      vRange: [-0.68, 0.68],
      opts: {nu: 6, nv: 5, color: P.green, wireColor: P.lightCyan, wireSt: 1.0, a: 0.62 * tier1On, yMaxScreen: 830},
    },
  ]);

  // Glowing vertical 3D data conduits piercing the three tiers cleanly.
  const pillarCoords: [number, number][] = [
    [-0.45, -0.35],
    [0.45, 0.35],
  ];
  pillarCoords.forEach(([px, py], i) => {
    const pBot = proj(cam, [px, py, 0.0]);
    const pTop = proj(cam, [px, py, 2.1]);
    drawCurve3D(
      g,
      cam,
      [
        [px, py, 0.0],
        [px, py, 2.1],
      ],
      P.lightCyan,
      {st: 2.4, a: unifiedOn * 0.8, glow: 8 * unifiedOn},
    );
    packet(g, [pBot, pTop], cycle(f, 78, i * 0.5), P.gold, unifiedOn, 5.5);
  });

  // Crisp right-aligned tier callouts inside left frame (x = 740..966, zero overlap with 3D strata!).
  const tierLabels = [
    {z: 2.1, y: 298, c: P.green, a: tier1On, title: 'Tier 1 · Accelerator HBM', sub: '极速显存驻留'},
    {z: 1.05, y: 500, c: P.cyan, a: tier2On, title: 'Tier 2 · DRAM + SSD Pool', sub: '分布式 RDMA 预加载池'},
    {z: 0.0, y: 716, c: P.orange, a: tier3On, title: 'Tier 3 · Filesystem', sub: '底层并行文件系统'},
  ] as const;
  tierLabels.forEach((tl) => {
    const edgePt = proj(cam, [0.95, 0.45, tl.z]);
    g.line([edgePt[0], edgePt[1], 714, tl.y], tl.c, 1.6, tl.a * 0.72, false, false, true);
    g.dot(edgePt[0], edgePt[1], 4.5, tl.c, tl.a);
    ink(g, tl.title, 724, tl.y - 12, 21, tl.a, P.white, 'left', 'anchor', 700);
    ink(g, tl.sub, 724, tl.y + 18, 20, tl.a * 0.88, tl.c, 'left');
  });

  // ── RIGHT HERO (x=1036..1824, y=154..840): Legacy Bottlenecks -> Unified Checkpoint Service ──
  // Legacy problems cleanly cross-fade out into the unified Checkpoint Service plane.
  if (probFs > 0.01 || probLayout > 0.01) {
    glassPanel(g, [1036, 198, 788, 260], P.coral, probFs, {fillA: 0.28, line: P.coral, st: 2.2, glow: 8 * probFs});
    ink(g, 'Legacy Flaw 1: Parallel Filesystems Too Slow', 1430, 264, 24, probFs, P.white, 'center', 'anchor', 700);
    ink(g, '高频权重切换被底层文件系统严重拖慢', 1430, 314, 21, probFs * 0.92, P.coral);
    ink(g, 'Trillions of Bytes Across Fleet Every Iteration', 1430, 376, 20, probFs * 0.85, P.gloss);

    glassPanel(g, [1036, 514, 788, 260], P.orange, probLayout, {fillA: 0.28, line: P.orange, st: 2.2, glow: 8 * probLayout});
    ink(g, 'Legacy Flaw 2: Incompatible Tensor Layouts', 1430, 580, 24, probLayout, P.white, 'center', 'anchor', 700);
    ink(g, '纯缓存层无法桥接训练与推理框架的异构分片格式', 1430, 630, 21, probLayout * 0.92, P.orange);
    ink(g, 'Trainer Shards  ≠  Rollout / Expert Quantized Layout', 1430, 692, 20, probLayout * 0.85, P.gloss);
  }

  // Unified Checkpoint Service Plane (cross-fades in cleanly on f=1026).
  const uVis = ramp(f, 1026, 42);
  if (uVis > 0.01) {
    glassPanel(g, [1036, 154, 788, 686], P.purple, uVis, {fillA: 0.22, line: P.purple, st: 2.4, glow: 12 * uVis});
    ink(g, 'Forge Checkpoint Service · 统一控制平面', 1430, 194, 26, uVis, P.white, 'center', 'anchor', 700);
    ink(g, 'One High-Bandwidth Plane Spanning All 3 Tiers', 1430, 228, 20, uVis * 0.88, P.pink);

    // Embedded Cross-Framework Format Converter (y=264..518).
    glassPanel(g, [1072, 264, 716, 250], P.gold, convOn * uVis, {
      fillA: 0.24,
      line: P.gold,
      st: 2,
      glow: 10 * convOn * uVis,
      main: false,
    });
    ink(g, 'Built-In Cross-Framework Format Converter', 1430, 300, 23, convOn * uVis, P.gold, 'center', 'anchor', 700);
    ink(g, '内置跨框架权重格式就地实时转换', 1430, 332, 20, convOn * uVis * 0.9, P.white);

    // Left / Center / Right conversion flow boxes inside converter.
    glassPanel(g, [1096, 366, 206, 118], P.purple, convOn * uVis, {fillA: 0.34, line: P.purple, st: 1.6, main: false});
    ink(g, 'Trainer Layout', 1199, 408, 21, convOn * uVis, P.white, 'center', 'anchor', 700);
    ink(g, 'TP / EP / FSDP', 1199, 444, 20, convOn * uVis * 0.88, P.gloss);

    glassPanel(g, [1354, 382, 152, 86], P.gold, convOn * uVis, {fillA: 0.38, line: P.gold, st: 1.8, main: false});
    ink(g, 'Reshard', 1430, 412, 21, convOn * uVis, P.white, 'center', 'anchor', 700);
    ink(g, '& Cast', 1430, 442, 21, convOn * uVis, P.gold, 'center', 'anchor', 700);

    glassPanel(g, [1558, 366, 206, 118], P.cyan, convOn * uVis, {fillA: 0.34, line: P.cyan, st: 1.6, main: false});
    ink(g, 'Inference / OPD', 1661, 408, 21, convOn * uVis, P.white, 'center', 'anchor', 700);
    ink(g, 'FP8 / Expert Tile', 1661, 444, 20, convOn * uVis * 0.88, P.lightCyan);

    const cPath1: XY[] = [
      [1302, 425],
      [1354, 425],
    ];
    const cPath2: XY[] = [
      [1506, 425],
      [1558, 425],
    ];
    g.line([1302, 425, 1354, 425], P.gold, 2.4, convOn * uVis, true);
    g.line([1506, 425, 1558, 425], P.cyan, 2.4, convOn * uVis, true);
    packet(g, cPath1, cycle(f, 52, 0), P.gold, convOn * uVis, 4.5);
    packet(g, cPath2, cycle(f, 52, 0.5), P.cyan, convOn * uVis, 4.5);

    // Three Unified High-Bandwidth Operations (y=548..812).
    const ops = [
      {y: 548, c: P.cyan, a: flow1On * uVis, title: 'Weight Sync (WS)', sub: '每轮新权重高速广播至 Rollout'},
      {y: 638, c: P.magenta, a: flow2On * uVis, title: 'MOPD Expert Swap', sub: '>40 专家模型零停滞按需切换'},
      {y: 728, c: P.green, a: flow3On * uVis, title: 'Fault Recovery Pull', sub: '备用节点秒级拉取最新权重续跑'},
    ] as const;

    ops.forEach((op, idx) => {
      glassPanel(g, [1072, op.y, 716, 72], op.c, op.a, {fillA: 0.28, line: op.c, st: 1.8, glow: 8 * op.a, main: false});
      ink(g, op.title, 1106, op.y + 36, 22, op.a, P.white, 'left', 'anchor', 700);
      ink(g, op.sub, 1756, op.y + 36, 20, op.a * 0.9, op.c, 'right');
      const rail: XY[] = [
        [1076, op.y + 68],
        [1784, op.y + 68],
      ];
      packet(g, rail, cycle(f, 84, idx * 0.33), op.c, op.a, 4.5);
    });
  }
};

// ── 4.10 · mopd_40_experts_time_multiplex_fig23 (2289f, stable=[1060, 1946]) ─
export const mopd40ExpertsFig23: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Fig 23 · >40 垂直专家偏斜流量与时分复用',
    'RDMA 预加载存储池将 3T 专家权重切换从 >100 s 压缩至 <10 s',
    'FIG 23 · MOPD EXPERTS',
    a0,
    P.cyan,
  );

  // Beat-synced reveals.
  const skewOn = Math.max(a0 * 0.48, ramp(f, 186, 38));
  const idleOn = ramp(f, 714, 42) * fall(f, 1160, 42);
  const muxOn = Math.max(a0 * 0.24, ramp(f, 1176, 44));
  const fsOn = Math.max(a0 * 0.28, ramp(f, 1518, 42));
  const rdmaOn = Math.max(a0 * 0.2, ramp(f, 1878, 44));
  const speedOn = ramp(f, 2112, 36);

  // ── LEFT PANEL (x=96..1136, y=150..838): Fig 23 Skewed Traffic + Time-Multiplexed Nodes ──
  glassPanel(g, [96, 150, 1040, 688], P.cyan, skewOn, {fillA: 0.14, line: P.cyan, st: 2, glow: 6 * skewOn});
  ink(g, 'Fig 23 · >40 Vertical Experts Traffic Skew', 616, 188, 25, skewOn, P.white, 'center', 'anchor', 700);
  ink(g, '单次 MOPD 同时挂接 >40 个垂直专家 · 流量高度偏斜', 616, 220, 20, skewOn * 0.88, P.lightCyan);

  // Skewed Zipfian histogram (20 representative bars across >40 experts).
  const hx0 = 148;
  const hx1 = 1084;
  const hyFloor = 516;
  const hMax = 248;
  const nBars = 20;
  const barStep = (hx1 - hx0) / nBars;

  g.line([hx0, hyFloor, hx1, hyFloor], P.white, 1.8, skewOn);
  g.line([hx0, hyFloor, hx0, hyFloor - hMax - 12], P.white, 1.8, skewOn);
  ink(g, 'Traffic', hx0 + 10, hyFloor - hMax - 16, 20, skewOn * 0.85, P.gloss, 'left');
  ink(g, 'Expert Rank (1 … >40 Vertical Specialists) →', (hx0 + hx1) / 2, hyFloor + 30, 20, skewOn * 0.88, P.gloss);

  // Dedicated-pool waste overlay (f=714..1160): shows huge empty silicon headroom above cold tail!
  if (idleOn > 0.01) {
    const ceilY = hyFloor - hMax * 0.86;
    g.line([hx0, ceilY, hx1, ceilY], P.coral, 2.2, idleOn, false, false, true);
    g.poly(
      [
        [hx0 + 4 * barStep, ceilY],
        [hx1, ceilY],
        [hx1, hyFloor - 22],
        [hx0 + 4 * barStep, hyFloor - 88],
      ],
      {fill: P.coral, fill2: P.bg, a: 0.28 * idleOn, line: P.coral, st: 0, main: false},
    );
    ink(g, 'Dedicated Pools → Huge Idle Silicon · 专属节点大面积空转', hx0 + 540, ceilY + 46, 22, idleOn, P.coral, 'center', 'anchor', 700);
  }

  // Draw the 20 skewed bars + smooth Zipfian envelope.
  const envPts: XY[] = [];
  for (let i = 0; i < nBars; i++) {
    const hFrac = 1 / Math.pow(1 + 0.44 * i, 1.32);
    const bh = hMax * hFrac * skewOn;
    const bx = hx0 + i * barStep + 4;
    const bw = barStep - 8;
    const colBar = i < 3 ? P.cyan : i < 8 ? P.blue : P.purple;
    g.gradRect([bx, hyFloor - bh, bw, bh], colBar, P.bg, {
      dir: 'y',
      line: colBar,
      st: 1.4,
      a: skewOn * mix(0.45, 0.82, hFrac),
      glow: i < 3 ? 8 * skewOn : 0,
      main: false,
    });
    envPts.push([bx + bw / 2, hyFloor - bh]);
  }
  g.path(envPts, P.lightCyan, 2.2, skewOn * 0.78);

  // Lower strip inside Left Panel: Time-Multiplexed Shared Expert Nodes (y=588..812).
  glassPanel(g, [140, 588, 952, 222], P.green, muxOn, {fillA: 0.22, line: P.green, st: 2.2, glow: 10 * muxOn});
  ink(g, 'Time-Multiplexed Shared Expert Nodes · 时分复用共享专家池', 616, 624, 23, muxOn, P.white, 'center', 'anchor', 700);

  const slots = [
    {label: 'Node Pool A', active: 'E1 · E14', c: P.cyan},
    {label: 'Node Pool B', active: 'E2 · E23', c: P.green},
    {label: 'Node Pool C', active: 'E3 · E31', c: P.gold},
    {label: 'Node Pool D', active: 'E4 · E42', c: P.purple},
  ] as const;
  slots.forEach((sl, idx) => {
    const sx = 168 + idx * 230;
    const sy = 656;
    const sw = 208;
    const sh = 104;
    const glowP = pulse(f, 96, idx * 0.25);
    glassPanel(g, [sx, sy, sw, sh], sl.c, muxOn, {
      fillA: mix(0.26, 0.42, glowP),
      line: sl.c,
      st: 1.8,
      glow: 8 * glowP * muxOn,
      main: false,
    });
    ink(g, sl.label, sx + sw / 2, sy + 34, 21, muxOn, P.white, 'center', 'anchor', 700);
    mono(g, sl.active, sx + sw / 2, sy + 72, 21, muxOn, sl.c);
  });
  ink(g, 'High Silicon Utilization — Provided 3T Weight Switching Is Fast', 616, 786, 20, muxOn * 0.92, P.green);

  // ── RIGHT PANEL (x=1184..1824, y=150..838): 3T Weight Switch Latency (>100 s -> <10 s) ──
  glassPanel(g, [1184, 150, 640, 688], P.gold, Math.max(a0 * 0.3, fsOn), {
    fillA: 0.14,
    line: P.gold,
    st: 2,
    glow: 6 * rdmaOn,
  });
  ink(g, '3T Expert Switch Latency', 1504, 190, 26, Math.max(a0 * 0.4, fsOn), P.white, 'center', 'anchor', 700);
  ink(g, '3T 级专家权重完整热切耗时', 1504, 224, 20, Math.max(a0 * 0.4, fsOn) * 0.88, P.gold);

  const lFloor = 718;
  const lMaxH = 384; // top = 334
  g.line([1236, lFloor, 1772, lFloor], P.white, 2, Math.max(a0 * 0.35, fsOn));

  // Left Bar: Filesystem >100 s
  const bxFs = 1284;
  const bxRdma = 1564;
  const bwL = 160;
  const hFs = lMaxH * 0.96 * fsOn;
  glassBar(g, [bxFs, lFloor - hFs, bwL, hFs], P.coral, fsOn, {fillA: 0.42, glow: 10 * fsOn});
  ink(g, '>100 s', bxFs + bwL / 2, lFloor - hFs - 30, 38, fsOn, P.coral, 'center', 'number', 700);
  ink(g, 'Filesystem', bxFs + bwL / 2, lFloor + 34, 22, fsOn, P.white, 'center', 'anchor', 700);
  ink(g, '文件系统加载', bxFs + bwL / 2, lFloor + 66, 20, fsOn * 0.88, P.gloss);

  // Right Bar: RDMA DRAM/SSD Pool <10 s (visually dramatic 1/10 height!)
  const hRdma = lMaxH * 0.095 * rdmaOn;
  glassBar(g, [bxRdma, lFloor - hRdma, bwL, hRdma], P.green, rdmaOn, {fillA: 0.44, glow: 14 * rdmaOn});
  ink(g, '<10 s', bxRdma + bwL / 2, lFloor - hRdma - 34, 42, rdmaOn, P.green, 'center', 'number', 700);
  ink(g, 'RDMA Pool', bxRdma + bwL / 2, lFloor + 34, 22, rdmaOn, P.green, 'center', 'anchor', 700);
  ink(g, 'DRAM/SSD 预加载', bxRdma + bwL / 2, lFloor + 66, 20, rdmaOn * 0.92, P.white);

  // Dramatic descending speedup arrow + >10x badge in the open space above the <10s bar!
  if (speedOn > 0.01) {
    const dropPath = hPath([bxFs + bwL + 16, lFloor - hFs + 44], [bxRdma + bwL / 2, lFloor - hRdma - 84]);
    g.path(dropPath, P.gold, 3, speedOn, false, true, 10 * speedOn);
    packet(g, dropPath, cycle(f, 56, 0), P.gold, speedOn, 5.5);

    glassPanel(g, [1494, 434, 294, 96], P.gold, speedOn, {
      fillA: 0.34,
      line: P.gold,
      st: 2.2,
      glow: 12 * speedOn,
      main: false,
    });
    ink(g, '>10× Faster', 1641, 470, 32, speedOn, P.gold, 'center', 'number', 700);
    ink(g, '3T 切换提速超 10 倍', 1641, 506, 20, speedOn, P.white);
  }
};

// ── 4.11 · delta_hot_switching_and_blocking_fig24_paper (2357f, stable=[1084, 2003]) ──
// WARM #F2F1EC .paper() CARD #2 — ONLY .paper() card in Act 4!
// Strict dark ink (P.bg + saturated P.blue/P.coral/P.green/P.purple/P.orange) on #F2F1EC paper.
export const deltaBlockingPaperFig24: Draw = (g, b) => {
  const f = b.frame;
  const a = clamp(f / 18);

  // Full publication-grade warm paper sheet (#F2F1EC + PAPER_EDGE #C8C6BE; height=760px = 85.4% <= 86%).
  g.paper([104, 106, 1712, 760], a);

  const normOn = Math.max(a * 0.42, ramp(f, 588, 38));
  const swapNorm = ramp(f, 750, 56);
  const blockOn = Math.max(a * 0.36, ramp(f, 996, 40));
  const unblockOn = ramp(f, 1340, 48);
  const deltaOn = Math.max(a * 0.3, ramp(f, 1470, 42));
  const rdmaOn = ramp(f, 2060, 40);

  // Top Header Row (y=144, crisp dark ink).
  ink(g, 'Fig 24 · 专家调度模式与增量热切换 · Expert Scheduling & Delta Hot-Switching', 144, 144, 29, a, P.bg, 'left', 'anchor', 700);
  ink(g, 'Paper Card #2', 1776, 144, 22, a, P.blue, 'right', 'anchor', 700);
  g.line([144, 170, 1776, 170], P.axis, 1.4, a * 0.55);

  // ── UPPER-LEFT: (a) Normal Mode (x=144..920, y=184..482) ──
  ink(g, '(a) Normal Mode · 常规候选队列切换', 144, 198, 24, normOn, P.bg, 'left', 'anchor', 700);
  g.rect([144, 220, 776, 258], P.axis, 1.4, normOn * 0.55);

  // Active Expert E1 (short queue: 2 tasks)
  ink(g, 'Active E1', 268, 248, 22, normOn, P.bg, 'center', 'anchor', 700);
  g.rect([204, 270, 128, 166], P.axis, 1.6, normOn * 0.7);
  for (let i = 0; i < 2; i++) {
    const by = 400 - i * 32;
    g.poly(
      [
        [214, by],
        [322, by],
        [322, by + 24],
        [214, by + 24],
      ],
      {fill: P.blue, line: P.bg, st: 1.2, a: normOn, fillAlpha: 0.32, main: false},
    );
  }
  ink(g, 'Q = 2', 268, 456, 20, normOn, P.bg);

  // Waiting Expert E2 (deep candidate queue: 5 tasks)
  ink(g, 'Waiting E2', 524, 248, 22, normOn, P.blue, 'center', 'anchor', 700);
  g.rect([460, 270, 128, 166], P.blue, 2.2, normOn);
  for (let i = 0; i < 5; i++) {
    const by = 400 - i * 30;
    g.poly(
      [
        [470, by],
        [578, by],
        [578, by + 22],
        [470, by + 22],
      ],
      {fill: P.blue, line: P.bg, st: 1.2, a: normOn, fillAlpha: 0.58, main: false},
    );
  }
  ink(g, 'Q = 5 (Deepest)', 524, 456, 20, normOn, P.blue, 'center', 'anchor', 700);

  // Swap arrow from E1 -> E2 when Q(E2) >> Q(E1).
  if (swapNorm > 0.01) {
    g.line([340, 344, 452, 344], P.blue, 3, swapNorm * normOn, true);
    ink(g, 'Swap', 396, 322, 20, swapNorm * normOn, P.blue, 'center', 'anchor', 700);
  }

  // Right callout inside Normal Mode box.
  ink(g, 'Swap Condition:', 756, 296, 21, normOn, P.bg, 'center', 'anchor', 700);
  tex(g, 'Q(E_{\\text{wait}}) \\gg Q(E_{\\text{act}})', 756, 344, 24, {
    a: normOn,
    color: P.blue,
    write: 1,
  });
  ink(g, '队列显著更深时切换', 756, 396, 20, normOn, P.bg);
  ink(g, 'Throughput-Driven', 756, 430, 20, normOn * 0.85, P.axis);

  // ── UPPER-RIGHT: (b) Blocking Mode (x=992..1776, y=184..482) ──
  ink(g, '(b) Blocking Mode · 抢占式疏通 FIFO 队首', 992, 198, 24, blockOn, P.coral, 'left', 'anchor', 700);
  g.rect([992, 220, 784, 258], P.coral, 1.8, blockOn * 0.78);

  // Mini Windowed FIFO bar at top of Panel (b) (y=236..290).
  g.rect([1018, 236, 736, 52], P.bg, 1.6, blockOn * 0.75);
  ink(g, 'Windowed FIFO:', 1036, 262, 20, blockOn, P.bg, 'left', 'anchor', 700);
  // Head slot cross-fades coral (blocked) -> green (unblocked!).
  g.poly(
    [
      [1214, 244],
      [1498, 244],
      [1498, 280],
      [1214, 280],
    ],
    {fill: P.coral, line: P.coral, st: 1.6, a: blockOn * (1 - unblockOn), fillAlpha: 0.28, main: false},
  );
  g.poly(
    [
      [1214, 244],
      [1498, 244],
      [1498, 280],
      [1214, 280],
    ],
    {fill: P.green, line: P.green, st: 1.6, a: blockOn * unblockOn, fillAlpha: 0.32, main: false},
  );
  ink(g, 'Head Traj → Needs E7', 1356, 262, 20, blockOn * (1 - unblockOn), P.coral, 'center', 'anchor', 700);
  ink(g, 'Head Unblocked · 队首疏通', 1356, 262, 20, blockOn * unblockOn, P.bg, 'center', 'anchor', 700);
  check(g, 1528, 262, 16, P.green, blockOn * unblockOn);
  ink(g, 'Pipeline Flows', 1648, 262, 20, blockOn * unblockOn, P.green, 'center', 'anchor', 700);

  // Below: Candidate E2 (larger queue) bypassed by Preemptive switch straight to E7!
  g.rect([1040, 318, 146, 134], P.axis, 1.5, blockOn * 0.7);
  ink(g, 'E2 (Q = 6)', 1113, 344, 20, blockOn, P.bg);
  ink(g, 'Deferred', 1113, 396, 20, blockOn * 0.75, P.axis);

  g.rect([1302, 318, 174, 134], P.coral, 2.4, blockOn);
  g.poly(
    [
      [1304, 320],
      [1474, 320],
      [1474, 450],
      [1304, 450],
    ],
    {fill: P.coral, a: blockOn * 0.16, line: P.coral, st: 0, main: false},
  );
  ink(g, 'Blocking E7', 1389, 354, 22, blockOn, P.coral, 'center', 'anchor', 700);
  ink(g, 'Q = 2 (Priority!)', 1389, 396, 20, blockOn, P.bg);
  ink(g, '抢占直切目标', 1389, 428, 20, blockOn, P.coral);

  // Curved bypass arrow from top-left over E2 straight into E7.
  g.bezier([1190, 386], [1230, 336], [1262, 336], [1298, 386], P.coral, {
    st: 3,
    a: blockOn,
    arrow: true,
  });
  ink(g, 'Preemptive Switch', 1630, 352, 22, blockOn, P.coral, 'center', 'anchor', 700);
  ink(g, '优先解开队首死锁', 1630, 390, 20, blockOn, P.bg);
  ink(g, 'Unblocks Whole FIFO', 1630, 426, 20, blockOn * Math.max(0.4, unblockOn), P.green, 'center', 'anchor', 700);

  // ── HORIZONTAL SECTION RULE (y=502) ──
  g.line([140, 502, 1780, 502], P.axis, 1.4, Math.max(a * 0.45, deltaOn * 0.75));

  // ── LOWER HALF: (c) Delta-Based Expert Hot-Switching (y=520..816) ──
  ink(g, '(c) Delta-Based Expert Hot-Switching · 共享底座与 1%–10% 压缩增量热切换', 140, 536, 24, deltaOn, P.bg, 'left', 'anchor', 700);

  // Left: Shared Base Checkpoint + Compressed Deltas (x=140..668, y=574..804).
  g.rect([140, 576, 244, 226], P.blue, 2.2, deltaOn);
  g.poly(
    [
      [142, 578],
      [382, 578],
      [382, 800],
      [142, 800],
    ],
    {fill: P.blue, a: deltaOn * 0.14, line: P.blue, st: 0, main: false},
  );
  ink(g, 'Shared Base', 262, 616, 23, deltaOn, P.bg, 'center', 'anchor', 700);
  ink(g, '共享底座权重', 262, 650, 20, deltaOn, P.blue);
  tex(g, 'W_{\\text{base}}', 262, 718, 34, {a: deltaOn, color: P.bg, write: 1});
  ink(g, 'Resident on Node', 262, 774, 20, deltaOn * 0.85, P.axis);

  // 3 tiny compressed Delta cassettes beside Base (x=422..674).
  const deltas = [
    {y: 580, texS: '\\Delta W_{1}', c: P.purple},
    {y: 652, texS: '\\Delta W_{2}', c: P.orange},
    {y: 724, texS: '\\Delta W_{k}', c: P.coral},
  ] as const;
  deltas.forEach((dl) => {
    g.rect([422, dl.y, 248, 56], dl.c, 2, deltaOn);
    g.poly(
      [
        [424, dl.y + 2],
        [668, dl.y + 2],
        [668, dl.y + 54],
        [424, dl.y + 54],
      ],
      {fill: dl.c, a: deltaOn * 0.16, line: dl.c, st: 0, main: false},
    );
    tex(g, dl.texS, 488, dl.y + 28, 24, {a: deltaOn, color: P.bg, write: 1});
    ink(g, '1%–10% Size', 598, dl.y + 28, 20, deltaOn, dl.c, 'center', 'anchor', 700);
  });

  // Middle: High-speed RDMA Fetch arrow (x=682..986).
  const rdmaPath: XY[] = [
    [682, 688],
    [986, 688],
  ];
  g.line([682, 688, 986, 688], P.green, 3.6, Math.max(deltaOn * 0.45, rdmaOn), true);
  packet(g, rdmaPath, cycle(f, 54, 0), P.green, Math.max(deltaOn * 0.4, rdmaOn), 5.5);
  ink(g, 'RDMA Fetch', 834, 650, 23, Math.max(deltaOn * 0.45, rdmaOn), P.green, 'center', 'anchor', 700);
  ink(g, 'Only 1%–10% Payload', 834, 724, 20, Math.max(deltaOn * 0.45, rdmaOn), P.bg);
  ink(g, '极小增量高速拉取', 834, 756, 20, Math.max(deltaOn * 0.45, rdmaOn), P.axis);

  // Right: On-Accelerator Decompression Box (x=1004..1780, y=576..802).
  g.rect([1004, 576, 776, 226], P.green, 2.4, deltaOn);
  g.poly(
    [
      [1006, 578],
      [1778, 578],
      [1778, 800],
      [1006, 800],
    ],
    {fill: P.green, a: deltaOn * 0.12, line: P.green, st: 0, main: false},
  );
  ink(g, 'On-Accelerator Decompression · 卡上就地解压合成', 1392, 616, 24, deltaOn, P.bg, 'center', 'anchor', 700);

  // Core equation in crisp dark ink on warm paper! write: 1830..1878 (well before stableFrame 2003!).
  tex(g, 'W_{k} = W_{\\text{base}} + \\mathrm{Decomp}(\\Delta W_{k})', 1392, 694, 32, {
    a: deltaOn,
    color: P.bg,
    write: ramp(f, 1830, 48),
  });
  ink(g, 'Zero Full-Checkpoint Transfer · 直接在加速卡内实时合成目标专家', 1392, 766, 20, Math.max(deltaOn * 0.45, rdmaOn), P.green, 'center', 'anchor', 700);

  // Publication source footnote (18px, role='source', dark ink, generous right/bottom margin).
  ink(g, 'MiniMax-M4 §6.4.1 · Fig 24', 1776, 838, 18, a, P.bg, 'right', 'source');
};

// ── 4.12 · scheduling_to_bidirectional_coopt_bridge (2431f, stable=[1138, 2066]) ──
export const bidirectionalCooptBridge: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.018, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    '从角色调度深入双向数据协同 · Beyond Role Scheduling',
    'Rollout 与 Trainer 共享同一批轨迹：四类结构产物双向互通，开启 Act 5',
    'BRIDGE → ACT 5',
    a0,
    P.gold,
  );

  // Beat-synced reveals.
  const recapOn = Math.max(a0 * 0.5, ramp(f, 24, 34)) * mix(1, 0.42, ramp(f, 640, 48));
  const towersOn = Math.max(a0 * 0.4, ramp(f, 576, 40));
  const sameTrajOn = ramp(f, 1008, 36);
  const art1 = Math.max(towersOn * 0.25, ramp(f, 1386, 36));
  const art2 = Math.max(towersOn * 0.25, ramp(f, 1488, 36));
  const art3 = Math.max(towersOn * 0.25, ramp(f, 1590, 36));
  const art4 = Math.max(towersOn * 0.25, ramp(f, 1686, 36));
  const backArcOn = ramp(f, 1812, 42);
  const act5On = ramp(f, 2040, 42);

  // ── UPPER RECAP STRIP (y=144..206): Act 4 Three Pillars ──
  const recaps = [
    {x: 112, w: 520, c: P.cyan, txt: 'Predictive EPD Scheduling · 预测式调度'},
    {x: 700, w: 520, c: P.gold, txt: 'Fast MegaEngine Semi-Async · 半异步快车道'},
    {x: 1288, w: 520, c: P.purple, txt: 'Delta Expert Hot-Switch · 增量专家热切'},
  ] as const;
  recaps.forEach((rc) => {
    glassPanel(g, [rc.x, 144, rc.w, 56], rc.c, recapOn, {fillA: 0.24, line: rc.c, st: 1.6, glow: 4 * recapOn, main: false});
    ink(g, rc.txt, rc.x + rc.w / 2, 172, 20, recapOn, P.white);
  });

  // ── LEFT & RIGHT MONOLITHS (y=244..714) ──
  glassPanel(g, [112, 244, 332, 466], P.cyan, towersOn, {fillA: 0.28, line: P.cyan, st: 2.4, glow: 12 * towersOn});
  ink(g, 'Rollout Engine', 278, 310, 28, towersOn, P.white, 'center', 'anchor', 700);
  ink(g, '推演采样侧', 278, 348, 22, towersOn * 0.9, P.lightCyan);
  ink(g, 'Generates Structural', 278, 452, 21, Math.max(towersOn * 0.5, sameTrajOn), P.white);
  ink(g, 'Trajectory Artifacts', 278, 486, 21, Math.max(towersOn * 0.5, sameTrajOn), P.cyan, 'center', 'anchor', 700);
  ink(g, '产出高价值中间结构', 278, 530, 20, Math.max(towersOn * 0.5, sameTrajOn), P.gloss);
  ink(g, 'Exact Same Trajectories', 278, 636, 20, sameTrajOn, P.gold);

  glassPanel(g, [1476, 244, 332, 466], P.purple, towersOn, {fillA: 0.28, line: P.purple, st: 2.4, glow: 12 * towersOn});
  ink(g, 'Trainer & Next Step', 1642, 310, 26, towersOn, P.white, 'center', 'anchor', 700);
  ink(g, '训练与下轮推演', 1642, 348, 22, towersOn * 0.9, P.pink);
  ink(g, 'Reuses Artifacts to', 1642, 452, 21, Math.max(towersOn * 0.5, backArcOn), P.white);
  ink(g, 'Accelerate Training', 1642, 486, 21, Math.max(towersOn * 0.5, backArcOn), P.purple, 'center', 'anchor', 700);
  ink(g, '& Next Rollout Step', 1642, 520, 21, Math.max(towersOn * 0.5, backArcOn), P.green, 'center', 'anchor', 700);
  ink(g, '双向协同突破硬件墙', 1642, 636, 20, backArcOn, P.gold);

  // ── CENTER 4 LUMINOUS STRUCTURAL ARTIFACT CARDS (x=548..1372, y=244..710) ──
  const artifacts = [
    {y: 246, c: P.cyan, a: art1, title: '1. Prefix Call Trees · 前缀调用树', sub: 'Shared Prefix Packing & Zero Redundant Compute'},
    {y: 368, c: P.gold, a: art2, title: '2. Per-Token Routes · 专家路由热图', sub: 'Exact MoE Routing Alignment & Load Balancing'},
    {y: 490, c: P.orange, a: art3, title: '3. Draft Rejection Anchors · 投机拒绝锚点', sub: 'Speculative Decoding Telemetry & Tree Verification'},
    {y: 612, c: P.green, a: art4, title: '4. Cached Vision Embeds · 视觉嵌入缓存', sub: 'Multimodal Encoder Reuse Across Rollout & Trainer'},
  ] as const;

  artifacts.forEach((art, idx) => {
    const cy = art.y + 49;
    const pIn = hPath([444, cy], [548, cy]);
    const pOut = hPath([1372, cy], [1476, cy]);

    g.path(pIn, art.c, 2.6, art.a * 0.9, false, false, 8 * art.a);
    g.path(pOut, art.c, 2.6, art.a * 0.9, false, false, 8 * art.a);
    packet(g, pIn, cycle(f, 58, idx * 0.25), art.c, art.a, 5.5);
    packet(g, pOut, cycle(f, 58, idx * 0.25 + 0.4), art.c, art.a, 5.5);

    glassPanel(g, [548, art.y, 824, 98], art.c, art.a, {
      fillA: 0.3,
      line: art.c,
      st: 2.2,
      glow: 10 * art.a,
    });
    ink(g, art.title, 960, art.y + 36, 24, art.a, P.white, 'center', 'anchor', 700);
    ink(g, art.sub, 960, art.y + 72, 20, art.a * 0.9, art.c);
  });

  // ── LOWER BIDIRECTIONAL FEEDBACK ARC (y=712..768) ──
  if (backArcOn > 0.01) {
    const retPts: XY[] = Array.from({length: 41}, (_, i) => {
      const t = i / 40;
      const x = mix(1642, 278, t);
      const y = 714 + 54 * Math.sin(Math.PI * t);
      return [x, y];
    });
    g.path(trace(retPts, backArcOn), P.lightCyan, 3, backArcOn * 0.92, false, false, 10 * backArcOn);
    packet(g, retPts, cycle(f, 92, 0), P.lightCyan, backArcOn, 6);
    packet(g, retPts, cycle(f, 92, 0.5), P.gold, backArcOn, 5);
    ink(g, '←  Bidirectional Feedback to Next Rollout Step · 反哺下一轮采样  ←', 960, 748, 21, backArcOn, P.lightCyan, 'center', 'anchor', 700);
  }

  // ── BOTTOM ACT 5 HORIZON PREVIEW BANNER (y=792..856, <= 890) ──
  if (act5On > 0.01) {
    glassPanel(g, [260, 792, 1400, 62], P.gold, act5On, {
      fillA: 0.3,
      line: P.gold,
      st: 2.2,
      glow: 14 * act5On,
    });
    ink(
      g,
      'Next: Act 5 · Bidirectional Co-Optimization, Fault Tolerance & AFlow · 双向协同优化与容错',
      960,
      823,
      24,
      act5On,
      P.gold,
      'center',
      'anchor',
      700,
    );
  }
};
