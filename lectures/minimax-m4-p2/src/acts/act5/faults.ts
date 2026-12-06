// Act 5.7–5.8: Tiered Online Fault Tolerance — Per-Iteration Async Snapshots & ~7 s HBM Recovery + Standby Pool.
import {
  Clock,
  Stage,
  P,
  bezPts,
  check,
  clamp,
  col,
  dial,
  glassBox,
  glassMorph,
  hPath,
  header,
  ink,
  intervals,
  mix,
  pill,
  rail,
  ramp,
  span,
  stream,
  tex,
  vPath,
} from './kit';

// ── 5.7 · RL Fault Tolerance & Per-Iteration Async Snapshots ────────────────
export function rlFaultToleranceAsyncSnapshots(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const rlHardA = ramp(f, 270, 34);
  const thetaWrite = ramp(f, 375, 44);
  const trajA = ramp(f, 480, 34);
  const asyncA = ramp(f, 790, 36);
  const snapA = ramp(f, 920, 36);
  const faultA = ramp(f, 1260, 34);
  const capA = ramp(f, 1340, 34);
  const recA = ramp(f, 1525, 36);

  header(g, 'Tiered Online Fault Tolerance · Async Snapshots', '逐迭代后台异步快照与主机内存即时回还', skel);

  // ── Top Comparison Band: Pre-Training vs Agentic RL (y = 122..314) ─────────
  glassBox(g, [140, 122, 770, 192], P.lightCyan, skel * 0.85, {fillA: 0.14, st: 1.6});
  ink(g, 'Pre-Training Fault Recovery', 174, 158, 24, skel, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '预训练容错 · 静态确定性数据流', 174, 192, 20, skel, P.gloss, 'left');
  pill(g, [174, 224, 340, 64], P.blue, 'Stateless Data Batches', skel, {sub: '无状态静态样本可重放', size: 20, subSize: 20, fillA: 0.28});
  pill(g, [536, 224, 340, 64], P.blue, 'Simple Checkpoint Resume', skel, {sub: '常规断点即可恢复', size: 20, subSize: 20, fillA: 0.28});

  const ha = Math.max(skel * 0.45, rlHardA);
  glassBox(g, [960, 122, 820, 192], P.coral, ha, {fillA: 0.18, glow: 8 * rlHardA, st: 1.9});
  ink(g, 'Agentic RL Fault Recovery (Harder)', 994, 158, 24, ha, P.coral, 'left', 'anchor', 700);
  ink(g, '强化学习容错 · 动态权重与昂贵长程轨迹', 994, 192, 20, ha, P.gloss, 'left');
  glassBox(g, [994, 224, 362, 66], P.orange, Math.max(ha * 0.6, ramp(f, 360, 28)), {fillA: 0.3, st: 1.5});
  tex(g, `${col(P.gold, '\\theta_{k}')} \\to ${col(P.coral, '\\theta_{k+1}')} \\;\\text{every iter}`, 1175, 257, 23, {
    a: ramp(f, 360, 28),
    write: thetaWrite,
  });
  pill(g, [1378, 224, 370, 66], P.coral, 'Long-Horizon Trajectories', Math.max(ha * 0.5, trajA), {
    sub: '长程有状态轨迹算力极难重来',
    size: 20,
    subSize: 20,
    fillA: 0.32,
  });

  // ── Middle Dual-Track Async Timeline (y = 352..646) ────────────────────────
  const ta = Math.max(skel * 0.45, asyncA);
  glassBox(g, [140, 352, 1640, 294], P.cyan, ta, {fillA: 0.14, glow: 6 * snapA, st: 1.8});
  ink(g, 'Per-Iteration Asynchronous Snapshots · 逐迭代无阻塞异步快照', 174, 386, 24, ta, P.white, 'left', 'anchor', 700);
  ink(g, 'Zero Training Compute Stall · 零计算阻塞', 1746, 386, 21, snapA, P.green, 'right', 'anchor', 700);

  const TX = 438;
  const TW = 1280;
  const IW = 300;
  const IGAP = 20;

  // Track 1: GPU Compute (continuous unbroken iterations!)
  ink(g, 'GPU Compute', 414, 464, 22, ta, P.cyan, 'right', 'anchor', 700);
  ink(g, '主算力流', 414, 492, 20, ta, P.gloss, 'right');
  rail(g, TX, TX + TW + 16, 514, ta * 0.75, P.axis);

  for (let i = 0; i < 4; i++) {
    const ix = TX + i * (IW + IGAP);
    const labelStr = i === 0 ? 'Iter k' : `Iter k+${i}`;
    const isHit = i === 2;
    if (isHit) {
      glassMorph(g, [ix, 434, IW, 66], P.cyan, P.coral, faultA * 0.8, ta, {fillA: 0.4, glow0: 4, glow1: 10, st: 1.7});
    } else {
      glassBox(g, [ix, 434, IW, 66], P.cyan, ta, {fillA: 0.38, glow: 5 * asyncA, st: 1.7});
    }
    ink(g, labelStr, ix + IW / 2, 467, 22, ta, P.white, 'center', 'number', 700);
  }

  // Track 2: Background Async Snapshots (overlapped in host DRAM)
  ink(g, 'Async Snap', 414, 574, 22, Math.max(ta * 0.5, snapA), P.green, 'right', 'anchor', 700);
  ink(g, '后台异步落盘', 414, 602, 20, Math.max(ta * 0.5, snapA), P.gloss, 'right');

  for (let i = 0; i < 3; i++) {
    const sx = TX + i * (IW + IGAP) + 120;
    const sw = 240;
    const sa = Math.max(ta * 0.35, ramp(f, 920 + i * 70, 32));
    // Diagonal handoff arrow from Iter end into background async snapshot
    const handoff = vPath([TX + i * (IW + IGAP) + IW - 40, 500], [sx + 30, 548], 16);
    g.path(handoff, P.green, 2.2, sa * 0.85, false, true);
    glassBox(g, [sx, 550, sw, 64], P.green, sa, {fillA: 0.38, glow: 6 * sa, st: 1.7});
    const sLbl = i === 0 ? 'Snap k (Done)' : `Snap k+${i} (Async)`;
    ink(g, sLbl, sx + sw / 2, 582, 20, sa, P.white, 'center', 'number', 700);
  }

  // Fault Marker on Iter k+2 + Gold Recovery Rollback Arc to Snap k+1 (<= 1 Iter lost!)
  if (faultA > 0.01) {
    const fx = TX + 2 * (IW + IGAP) + 185;
    g.line([fx, 412, fx, 514], P.coral, 3.2, faultA, false, true, false, 10);
    ink(g, 'Node Fault!', fx, 404, 20, faultA, P.coral, 'center', 'anchor', 700);
    const snapSafeX = TX + (IW + IGAP) + 240;
    const rollArc = bezPts([fx, 432], [mix(fx, snapSafeX, 0.5), 392], [mix(fx, snapSafeX, 0.5), 392], [snapSafeX, 548], 24);
    g.path(rollArc, P.gold, 3.2, faultA, true, true, 10);
    stream(g, f, 1280, rollArc, 54, 2, P.gold, faultA, 5.5);
  }

  // ── Bottom Band: Max Loss Cap + Instant Host RAM Recycle to KV Pool (y = 684..840) ──
  glassBox(g, [140, 684, 510, 156], P.gold, Math.max(ta * 0.4, capA), {fillA: 0.24, glow: 10 * capA, st: 2.0});
  ink(g, '1 Iter', 265, 762, 52, Math.max(ta * 0.4, capA), P.gold, 'center', 'number', 700);
  ink(g, 'Worst-Case Loss Cap', 385, 738, 22, Math.max(ta * 0.4, capA), P.white, 'left', 'anchor', 700);
  ink(g, '单次故障损失硬性封顶', 385, 778, 20, Math.max(ta * 0.4, capA), P.gloss, 'left');

  // Host Memory Instant Recycle -> Distributed KV Cache Pool
  const ra = Math.max(ta * 0.3, recA);
  glassBox(g, [685, 684, 1095, 156], P.cyan, ra, {fillA: 0.16, glow: 8 * recA, st: 1.8});
  pill(g, [715, 714, 296, 96], P.gold, 'Host Snapshot DRAM', ra, {
    sub: '快照落盘后立即释放',
    size: 21,
    subSize: 20,
    fillA: 0.34,
  });

  const recPath = hPath([1011, 762], [1192, 762], 20);
  g.path(recPath, P.green, 3.4, recA, true, false, 8 * recA);
  stream(g, f, 1550, recPath, 42, 2, P.green, recA, 6);
  ink(g, 'Instant Recycle', 1102, 732, 20, recA, P.green, 'center', 'anchor', 700);
  ink(g, '即时归还', 1102, 792, 20, recA, P.gloss);

  glassBox(g, [1198, 708, 550, 108], P.cyan, ra, {fillA: 0.26, glow: 8 * recA, st: 1.7});
  ink(g, 'Distributed KV Cache Pool · 分布式 KV 缓存池', 1473, 738, 21, ra, P.white, 'center', 'anchor', 700);
  intervals(g, [1226, 762, 494, 36], 12, ra, {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.cyan,
    hi2: P.green,
    base: 0.34,
    lit: i => recA * clamp(ramp(f, 1550, 54) * 12 - i),
    glow: 8,
  });
}

// ── 5.8 · HBM-Resident ~7 s Recovery & Preemptible Standby Pool ─────────────
export function hbmResident7sRecovery(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const crashA = ramp(f, 70, 30);
  const stallA = ramp(f, 175, 32);
  const holderA = ramp(f, 360, 34);
  const reclaimT = span(f, 585, 745);
  const fallbackA = ramp(f, 795, 32);
  const intactA = ramp(f, 945, 34);
  const eccA = ramp(f, 1135, 34);
  const swapT = span(f, 1285, 1420);
  const standbyUtilA = ramp(f, 1445, 34);

  header(g, 'Tiered Online Recovery · ~7 s HBM Reclaim & Standby', '本地常驻句柄秒级收回与可抢占备用池热顶替', skel);

  // ── Left Track: Transient Process Crash (~7 s Local HBM Reclaim) (x = 135..930) ──
  glassBox(g, [135, 124, 795, 718], P.cyan, skel * 0.92, {fillA: 0.14, glow: 6 * reclaimT, st: 1.8});
  ink(g, 'Track 1 · Transient Process Crash', 168, 160, 24, skel, P.cyan, 'left', 'anchor', 700);
  ink(g, '瞬时进程崩溃：本地 HBM 句柄 7 秒收回', 168, 192, 20, skel, P.gloss, 'left');

  // Worker box smoothly morphing from Crash (coral) -> Replacement Reclaimed (green)
  glassMorph(g, [168, 224, 412, 92], P.coral, P.green, reclaimT, Math.max(skel * 0.6, crashA), {
    fillA: 0.36,
    glow0: 8 * crashA,
    glow1: 10,
    st: 1.8,
  });
  ink(g, 'Inference Worker Crash', 374, 256, 22, Math.max(skel * 0.5, crashA) * (1 - reclaimT), P.coral, 'center', 'anchor', 700);
  ink(g, '进程意外退出', 374, 290, 20, Math.max(skel * 0.5, crashA) * (1 - reclaimT), P.gloss);
  ink(g, 'Replacement Worker Active', 374, 256, 22, reclaimT, P.green, 'center', 'anchor', 700);
  ink(g, '新进程秒级接管常驻权重', 374, 290, 20, reclaimT, P.white);

  // Local Holder Daemon preserving HBM handles by reference
  const hA = Math.max(skel * 0.4, holderA);
  pill(g, [168, 366, 412, 102], P.gold, 'Local Holder Daemon (By Ref)', hA, {
    sub: '常驻守护进程持有 HBM 权重句柄',
    size: 21,
    subSize: 20,
    fillA: 0.34,
    glow: 8 * holderA,
  });

  // Bidirectional handle-passing arrows
  const refDown = vPath([300, 316], [300, 366], 14);
  const refUp = vPath([448, 366], [448, 316], 14);
  g.path(refDown, P.gold, 2.6, hA, true);
  g.path(refUp, P.green, 3.0, reclaimT, true, false, 8 * reclaimT);
  stream(g, f, 600, refUp, 38, 2, P.green, reclaimT, 5.5);

  // Glowing ~7 s Dial Gauge (cx = 760, cy = 342, r = 80)
  dial(g, 760, 342, 80, reclaimT, P.green, Math.max(skel * 0.45, holderA), reclaimT);
  ink(g, '~7 s', 760, 328, 42, Math.max(skel * 0.4, reclaimT), P.green, 'center', 'number', 700);
  ink(g, 'HBM Reclaim', 760, 372, 20, Math.max(skel * 0.4, reclaimT), P.white, 'center', 'anchor', 700);

  // Speed Contrast Bars (y = 502..616): Naive TB Reload (Minutes) vs Local HBM (~7 s)
  glassBox(g, [168, 502, 728, 118], P.axis, Math.max(skel * 0.45, stallA), {fillA: 0.14, st: 1.4});
  ink(g, 'Naive TB Storage Reload', 192, 536, 20, stallA, P.coral, 'left', 'anchor', 700);
  g.gradRect([448, 520, 420, 30], P.coral, P.orange, {a: stallA * 0.85, line: P.white, st: 1.2});
  ink(g, 'Minutes Stall', 658, 535, 20, stallA, P.white, 'center', 'anchor', 700);

  ink(g, 'Local HBM Reclaim', 192, 586, 20, reclaimT, P.green, 'left', 'anchor', 700);
  g.gradRect([448, 570, 56, 30], P.green, P.cyan, {a: reclaimT, line: P.white, st: 1.4, glow: 8 * reclaimT});
  ink(g, '~7 s (Zero Storage I/O)', 520, 585, 20, reclaimT, P.green, 'left', 'number', 700);

  // Fallback & Intact State Cards (y = 642..814)
  pill(g, [168, 642, 728, 64], P.lightCyan, 'Cross-Node Rebuild → Checkpoint Service Fallback', fallbackA, {
    size: 20,
    fillA: 0.24,
    dashed: true,
  });
  glassBox(g, [168, 724, 728, 92], P.green, intactA, {fillA: 0.24, glow: 6 * intactA, st: 1.8});
  check(g, 206, 756, 15, P.green, intactA);
  ink(g, 'AFlow Sandboxes Intact · 沙箱常驻不掉线', 232, 756, 20, intactA, P.white, 'left', 'anchor', 700);
  check(g, 206, 792, 15, P.green, intactA);
  ink(g, 'In-Flight Prefixes Preserved · 在途前缀零丢失', 232, 792, 20, intactA, P.gloss, 'left');

  // ── Right Track: Machine ECC / NIC Fault -> Preemptible Standby Hot-Swap (x = 975..1785) ──
  const ea = Math.max(skel * 0.35, eccA);
  glassBox(g, [975, 124, 810, 718], P.purple, ea, {fillA: 0.14, glow: 6 * swapT, st: 1.8});
  ink(g, 'Track 2 · Machine ECC / NIC Fault', 1008, 160, 24, ea, P.purple, 'left', 'anchor', 700);
  ink(g, '硬件级故障：可抢占备用池无重启热顶替', 1008, 192, 20, ea, P.gloss, 'left');

  // Active Cluster Row (4 nodes N0..N3)
  ink(g, 'Active Rollout Cluster · 活跃集群节点', 1008, 232, 21, ea, P.white, 'left', 'anchor', 700);
  for (let i = 0; i < 4; i++) {
    const nx = 1008 + i * 192;
    const isFault = i === 2;
    if (isFault) {
      // N2: starts blue -> flashes coral ECC/NIC fault -> smoothly replaced by emerald Standby S1!
      const faultOnly = eccA * (1 - swapT);
      const baseBlue = ea * (1 - eccA);
      if (baseBlue > 0.005) glassBox(g, [nx, 256, 170, 120], P.blue, baseBlue, {fillA: 0.34, st: 1.6});
      if (faultOnly > 0.005) glassBox(g, [nx, 256, 170, 120], P.coral, faultOnly, {fillA: 0.42, glow: 10, st: 2.0});
      if (swapT > 0.005) glassBox(g, [nx, 256, 170, 120], P.green, swapT, {fillA: 0.4, glow: 12, st: 2.0});

      ink(g, 'Node 2', nx + 85, 290, 21, Math.max(baseBlue, faultOnly), P.white, 'center', 'number', 700);
      ink(g, 'ECC / NIC!', nx + 85, 336, 20, faultOnly, P.coral, 'center', 'anchor', 700);
      ink(g, 'Standby S1', nx + 85, 290, 21, swapT, P.green, 'center', 'anchor', 700);
      ink(g, 'Hot-Swapped', nx + 85, 336, 20, swapT, P.white, 'center', 'anchor', 700);
    } else {
      glassBox(g, [nx, 256, 170, 120], P.cyan, ea, {fillA: 0.32, st: 1.6});
      ink(g, `Node ${i}`, nx + 85, 292, 21, ea, P.white, 'center', 'number', 700);
      ink(g, 'Healthy', nx + 85, 336, 20, ea, P.green, 'center', 'anchor', 700);
    }
  }

  // Hot-swap curved conduit from Standby S1 into Node 2 slot
  const swapPath = bezPts([1155, 514], [1155, 434], [1477, 456], [1477, 380], 24);
  g.path(swapPath, P.green, 3.4, swapT, true, false, 10 * swapT);
  stream(g, f, 1295, swapPath, 42, 2, P.green, swapT, 6);
  ink(g, 'Hot-Swap · 无重启顶替', 1318, 436, 20, swapT, P.green, 'center', 'anchor', 700);

  // Preemptible Standby Pool Box (y = 486..690)
  glassBox(g, [1008, 486, 744, 204], P.lightCyan, ea, {fillA: 0.18, glow: 6 * standbyUtilA, st: 1.8});
  ink(g, 'Preemptible Standby Pool · 可抢占备用池', 1036, 520, 22, ea, P.lightCyan, 'left', 'anchor', 700);

  const standbys = ['Standby S1', 'Standby S2', 'Standby S3'];
  standbys.forEach((lbl, i) => {
    const sx = 1036 + i * 238;
    const isPromoted = i === 0;
    const a = isPromoted ? ea * mix(1, 0.35, swapT) : ea;
    pill(g, [sx, 548, 214, 64], isPromoted ? P.green : P.purple, lbl, a, {
      sub: isPromoted ? '已热切换顶替' : '低优采样 + DRAM/SSD',
      size: 20,
      subSize: 20,
      fillA: 0.32,
    });
  });

  ink(
    g,
    'Normal Time: Contributes Low-Priority Rollout + DRAM / SSD Storage',
    1380,
    654,
    20,
    Math.max(ea * 0.5, standbyUtilA),
    P.white,
    'center',
    'anchor',
    700,
  );

  // Bottom Summary Pill (y = 724..816)
  pill(g, [1008, 724, 744, 92], P.green, 'Zero Cluster Restart · Zero Idle Standby Tax', Math.max(swapT, standbyUtilA), {
    sub: '硬件故障无感热替 · 闲时零算力浪费',
    size: 22,
    subSize: 20,
    fillA: 0.3,
    glow: 8 * standbyUtilA,
  });
}
