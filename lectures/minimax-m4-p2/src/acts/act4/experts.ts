// Forge Post-Training Infra (Part 1) · Scenes 9–12:
// 9.  checkpoint_service_unified_plane (matte 3D storage tiers, zero glow)
// 10. mopd_40_experts_time_multiplex_fig23
// 11. delta_hot_switching_and_blocking_fig24_paper (Warm #F2F1EC .paper() Card #2)
// 12. scheduling_to_bidirectional_coopt_bridge (ZERO chapter/act meta-text!)
// Pure 3Blue1Brown matte vector aesthetic on #000000 (and #F2F1EC on Scene 11).
import {drawSurfaces3D, makeCam3D} from '../../cinema3d';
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

// ── Scene 9 · checkpoint_service_unified_plane (2205f, stable=[1038, 1874]) ──
export const checkpointServicePlane: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beats:
  // Parallel filesystems too slow: @468..696
  // Incompatible tensor layouts across training & inference: @744..1020
  // Unified Checkpoint Service spanning 3 tiers: @1086..1320
  //   filesystem @1338, DRAM+SSD pool @1404..1530, accelerator HBM @1578..1614
  // Built-in cross-framework weight format conversion: @1674..1788
  // Unified high-bandwidth control plane: @1860..2160
  const fsBeat = ramp(f, 450, 36) * fall(f, 740, 36);
  const mismatchBeat = ramp(f, 740, 36) * fall(f, 1080, 36);
  const t1Beat = ramp(f, 1320, 32) * fall(f, 1410, 32);
  const t2Beat = ramp(f, 1400, 32) * fall(f, 1570, 32);
  const t3Beat = ramp(f, 1565, 32) * fall(f, 1675, 32);
  const convBeat = ramp(f, 1665, 36);
  const unifiedOn = ramp(f, 1085, 44);

  const aFS = env * spot(Math.max(fsBeat, t1Beat, convBeat * 0.85, fall(f, 450, 36) * 0.72), 0.32);
  const aPool = env * spot(Math.max(t2Beat, convBeat * 0.92, fall(f, 450, 36) * 0.72), 0.32);
  const aHBM = env * spot(Math.max(t3Beat, convBeat * 0.95, fall(f, 450, 36) * 0.72), 0.32);
  const aConv = env * mix(0.28, 1, unifiedOn);

  // Subtle living 3D camera over the 3 stacked matte storage planes (ZERO glow!).
  const cam = makeCam3D({
    yaw: -0.58 + 0.045 * Math.sin(f / 260),
    pitch: 0.44,
    dist: 6.2,
    cx: 960,
    cy: 472,
    scale: 940,
  });

  // Painter-sorted 3 matte horizontal storage planes (bottom=FS, mid=DRAM+SSD, top=HBM).
  drawSurfaces3D(g, cam, [
    {
      fn: () => -1.05,
      uRange: [-1.55, 1.55],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 6,
        nv: 5,
        color: P.blue,
        wireColor: P.white,
        wireSt: 0.8,
        a: aFS * 0.42,
        shadeStrength: 0.25,
        yMaxScreen: 855,
      },
    },
    {
      fn: () => 0.0,
      uRange: [-1.32, 1.32],
      vRange: [-0.98, 0.98],
      opts: {
        nu: 6,
        nv: 5,
        color: P.lightCyan,
        wireColor: P.white,
        wireSt: 0.85,
        a: aPool * 0.52,
        shadeStrength: 0.25,
        yMaxScreen: 855,
      },
    },
    {
      fn: () => 1.05,
      uRange: [-1.08, 1.08],
      vRange: [-0.82, 0.82],
      opts: {
        nu: 6,
        nv: 5,
        color: P.green,
        wireColor: P.white,
        wireSt: 0.9,
        a: aHBM * 0.58,
        shadeStrength: 0.25,
        yMaxScreen: 855,
      },
    },
  ]);

  // Crisp 4-corner perimeter outline on each 3D tier (using g.path — zero interior crosshairs hitting the hub!).
  const tierBorder = (rx3: number, ry3: number, z3: number, aBorder: number) => {
    const corners: XY[] = [
      [-rx3, -ry3],
      [rx3, -ry3],
      [rx3, ry3],
      [-rx3, ry3],
      [-rx3, -ry3],
    ].map(([ux, uy]) => {
      const p = cam.project([ux, uy, z3]);
      return [p.x, p.y] as XY;
    });
    g.path(corners, P.white, 1.15, aBorder, true);
  };
  tierBorder(1.55, 1.15, -1.05, aFS * 0.72);
  tierBorder(1.32, 0.98, 0.0, aPool * 0.78);
  tierBorder(1.08, 0.82, 1.05, aHBM * 0.84);

  // Clean tier labels projected right beside each 3D plane's front-right corner.
  const pFS = cam.project([1.62, -0.95, -1.05]);
  const pPool = cam.project([1.4, -0.82, 0.0]);
  const pHBM = cam.project([1.16, -0.68, 1.05]);
  ink(g, 'Filesystem', pFS.x + 14, pFS.y, 21, aFS, P.blue, 'left', 'anchor', 700);
  ink(g, 'DRAM + SSD Pool', pPool.x + 14, pPool.y, 21, aPool, P.lightCyan, 'left', 'anchor', 700);
  ink(g, 'Accelerator HBM', pHBM.x + 14, pHBM.y, 21, aHBM, P.green, 'left', 'anchor', 700);

  // ── Central Vertical Format Converter Pipe (split cleanly at hub outer borders — ZERO line-thru!) ──
  const pTop = cam.project([0, 0, 1.35]);
  const pMid = cam.project([0, 0, 0.0]);
  const pBot = cam.project([0, 0, -1.25]);
  const hubW = 280;
  const hubH = 82;
  const hubTop = pMid.y - hubH * 0.5 - 6;
  const hubBot = pMid.y + hubH * 0.5 + 6;

  // Upper vertical pipe (hub outer top -> Accelerator HBM)
  g.line([pMid.x, hubTop, pTop.x, pTop.y], P.gold, 2.4, aConv * 0.9, true);
  g.line([pTop.x, pTop.y, pMid.x, hubTop], P.gold, 2.4, aConv * 0.9, true);
  // Lower vertical pipe (Filesystem -> hub outer bottom)
  g.line([pBot.x, pBot.y, pMid.x, hubBot], P.gold, 2.4, aConv * 0.9, true);
  g.line([pMid.x, hubBot, pBot.x, pBot.y], P.gold, 2.4, aConv * 0.9, true);

  // Crisp matte Format Converter hub centered between upper & lower pipes.
  matteBox(g, [pMid.x - hubW * 0.5, pMid.y - hubH * 0.5, hubW, hubH], P.bg, aConv, {
    fillA: 0.96,
    line: P.gold,
    st: 2.0,
    main: true,
  });
  ink(g, 'Checkpoint Service', pMid.x, pMid.y - 14, 22, aConv, P.gold, 'center', 'anchor', 700);
  ink(g, 'Format Converter', pMid.x, pMid.y + 18, 20, aConv * 0.92, P.white);

  // Top centered concise label (stacked bilingual, zero middots!).
  ink(g, 'Unified Checkpoint Service', 960, 88, 28, env * 0.94, P.white, 'center', 'anchor', 700);
  ink(g, '统一存储与格式转换平面', 960, 124, 20, env * 0.72, P.gloss);

  // ── Left Endpoint: Trainer (x = 125..365) ───────────────────────────────
  const aEnd = env * mix(0.65, 1, Math.max(mismatchBeat, convBeat));
  matteBox(g, [130, 355, 225, 165], P.orange, aEnd, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Trainer', 242, 418, 26, aEnd, P.bg, 'center', 'anchor', 700);
  ink(g, 'TP / PP / EP', 242, 456, 20, aEnd * 0.9, P.bg);

  // ── Right Endpoints: Rollout & OPD Experts (x = 1565..1795) ─────────────
  matteBox(g, [1565, 225, 225, 126], P.cyan, aEnd, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'Rollout', 1678, 274, 25, aEnd, P.bg, 'center', 'anchor', 700);
  ink(g, 'Inference Layout', 1678, 310, 20, aEnd * 0.9, P.bg);

  matteBox(g, [1565, 525, 225, 126], P.magenta, aEnd, {fillA: 0.84, line: P.white, st: 1.25, main: true});
  ink(g, 'OPD Experts', 1678, 574, 24, aEnd, P.white, 'center', 'anchor', 700);
  ink(g, 'Expert Shards', 1678, 610, 20, aEnd * 0.9, P.white);

  // Clean horizontal flow pipes stopping cleanly outside the hub outer borders.
  const pIn: XY[] = [
    [355, 438],
    [pMid.x - hubW * 0.5 - 6, pMid.y],
  ];
  const pOutTop: XY[] = [
    [pMid.x + hubW * 0.5 + 6, pMid.y - 14],
    [1465, pMid.y - 14],
    [1465, 288],
    [1563, 288],
  ];
  const pOutBot: XY[] = [
    [pMid.x + hubW * 0.5 + 6, pMid.y + 14],
    [1465, pMid.y + 14],
    [1465, 588],
    [1563, 588],
  ];

  // Smoothly cross-fade incompatible red dashed line -> clean gold/cyan unified pipe!
  const cleanPipe = ramp(f, 1650, 50);
  g.line([pIn[0][0], pIn[0][1], pIn[1][0], pIn[1][1]], P.coral, 2.0, aEnd * (1 - cleanPipe) * 0.8, true, false, true);
  g.line([pIn[0][0], pIn[0][1], pIn[1][0], pIn[1][1]], P.orange, 2.2, aEnd * cleanPipe, true);

  ortho(g, pOutTop, P.cyan, 2.0, aConv, true);
  ortho(g, pOutBot, P.magenta, 2.0, aConv, true);

  // Travelling matte weight packets flowing cleanly through the unified control plane.
  if (unifiedOn > 0.02) {
    matteDot(g, pIn, cycle(f, 84, 0.0), P.orange, env * unifiedOn, 5.2);
    matteDot(g, pOutTop, cycle(f, 92, 0.3), P.cyan, env * unifiedOn, 5.2);
    matteDot(g, pOutBot, cycle(f, 92, 0.7), P.magenta, env * unifiedOn, 5.2);
    matteDot(g, [[pBot.x, pBot.y], [pMid.x, hubBot]], cycle(f, 88, 0.25), P.gold, env * unifiedOn, 4.6);
    matteDot(g, [[pMid.x, hubTop], [pTop.x, pTop.y]], cycle(f, 88, 0.75), P.gold, env * unifiedOn, 4.6);
  }

  // Quiet bottom caption when incompatible layouts are mentioned (@744..1060), zero middots!
  ink(g, 'Incompatible Tensor Layouts', 960, 816, 22, env * mismatchBeat, P.coral, 'center', 'anchor', 700);
  ink(g, 'Weight Sync   /   Expert Swap   /   Recovery Pull', 960, 816, 22, env * ramp(f, 1840, 38), P.lightCyan);
};

// ── Scene 10 · mopd_40_experts_time_multiplex_fig23 (2300f, stable=[1065, 1955]) ──
export const mopd40ExpertsFig23: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  cite(g, 'Fig 23', env);

  // Beats synced to realigned 2300f word timings:
  // >40 vertical-domain experts with skewed distribution: @462..726
  // Dedicated pools waste idle silicon: @744..1140
  // Time-multiplexing on shared Expert Nodes: @1158..1500
  // 3T checkpoint from filesystem >100 s -> RDMA pool <10 s: @1524..2238
  const idleOn = ramp(f, 740, 40) * fall(f, 1140, 44);
  const muxOn = ramp(f, 1140, 48);
  const latPhase = ramp(f, 1510, 40);

  const aLeft = env * spot(fall(f, 1510, 40), 0.38);
  const aRight = env * spot(latPhase, 0.32);

  // ── LEFT APPARATUS: Fig 23 Skewed >40 Experts Histogram -> Time-Multiplex Collapse ──
  const hx0 = 135;
  const hW = 975;
  const hy0 = 512;
  const hH = 335;
  const hCx = hx0 + hW * 0.5;

  ink(g, '>40 Vertical Experts (Skewed Traffic)', hCx, 112, 27, aLeft, P.white, 'center', 'anchor', 700);
  axesGrid(g, hx0, hy0, hW, hH, 4, aLeft);
  ink(g, 'Traffic', hx0 + 12, hy0 - hH - 16, 20, aLeft * 0.72, P.gloss, 'left');

  // 24 crisp matte Zipf bars representing >40 skewed experts.
  const nBars = 24;
  const stepX = (hW - 44) / nBars;
  const bw = stepX - 7;
  const growH = Math.max(0.25, ramp(f, 180, 68));

  for (let i = 0; i < nBars; i++) {
    const bx = hx0 + 22 + i * stepX;
    const frac = 0.94 / Math.pow(i + 1, 0.86);
    const bh = Math.max(12, hH * frac * growH);
    const colBar = i < 3 ? P.magenta : i < 8 ? P.cyan : P.blue;

    // Dedicated pool idle silicon waste rectangle above short tail bars (@740..1140)!
    if (idleOn > 0.01 && i >= 3) {
      const capH = hH * 0.78;
      g.rect([bx, hy0 - capH, bw, capH - bh], P.coral, 1.15, aLeft * idleOn * 0.65, false, true);
    }

    matteBox(g, [bx, hy0 - bh, bw, bh], colBar, aLeft, {
      fillA: 0.84,
      line: P.white,
      st: 1.0,
      main: true,
    });
  }
  ink(g, 'E1', hx0 + 22 + bw * 0.5, hy0 + 24, 20, aLeft * 0.85, P.magenta);
  ink(g, '… 40+ Experts', hx0 + hW - 14, hy0 + 24, 20, aLeft * 0.85, P.gloss, 'right');

  // Idle Silicon callout during dedicated-pool beat (@740..1140)
  if (idleOn > 0.01) {
    ink(g, 'Idle Dedicated Silicon', hx0 + hW * 0.62, hy0 - hH * 0.54, 23, aLeft * idleOn, P.coral, 'center', 'anchor', 700);
    ink(g, '算力空转', hx0 + hW * 0.62, hy0 - hH * 0.44, 20, aLeft * idleOn * 0.88, P.coral);
  }

  // Compact Time-Multiplexed Shared Expert Pool ribbon below histogram (y = 604..682)
  const muxY = 604;
  const muxH = 78;
  const muxX = hx0 + 22;
  const muxW = hW - 44;
  const slots: readonly [string, number, string][] = [
    ['E1', 0.22, P.magenta],
    ['E2', 0.16, P.magenta],
    ['E3', 0.13, P.magenta],
    ['E4–E8', 0.19, P.cyan],
    ['E9–E22', 0.16, P.blue],
    ['E23–E40+', 0.14, P.green],
  ];
  let curX = muxX;
  for (const [sLbl, sFrac, sCol] of slots) {
    const sw = muxW * sFrac;
    matteBox(g, [curX, muxY, sw - 4, muxH], sCol, aLeft * mix(0.26, 1, muxOn), {
      fillA: 0.84,
      line: P.white,
      st: 1.25,
      main: true,
    });
    ink(g, sLbl, curX + (sw - 4) * 0.5, muxY + muxH * 0.52, 20, aLeft * mix(0.3, 1, muxOn), sCol === P.magenta || sCol === P.blue ? P.white : P.bg, 'center', 'anchor', 700);
    curX += sw;
  }
  surround(g, [muxX - 6, muxY - 6, muxW + 8, muxH + 12], P.gold, aLeft * muxOn * fall(f, 1510, 40) * 0.85, 1.5, false);
  ink(g, 'Time-Multiplexed Shared Expert Pool', hCx, muxY + muxH + 34, 22, aLeft * mix(0.38, 1, muxOn), P.green, 'center', 'anchor', 700);
  ink(g, '时分复用', hCx, muxY + muxH + 64, 20, aLeft * mix(0.32, 0.86, muxOn), P.gloss);

  // ── RIGHT APPARATUS: Dramatic 2-Bar 3T Weight Swap Latency Drop (x=1245..1795) ──
  const rx0 = 1245;
  const rW = 550;
  const ry0 = 682;
  const rH = 445;
  const rCx = rx0 + rW * 0.5;

  ink(g, '3T Weight Swap Latency', rCx, 112, 27, aRight, P.white, 'center', 'anchor', 700);
  ink(g, '单次 3T 权重切换耗时', rCx, 148, 20, aRight * 0.78, P.gloss);

  axesGrid(g, rx0, ry0, rW, rH, 4, aRight);
  mono(g, '100 s', rx0 - 12, ry0 - 400, 20, aRight * 0.75, P.gloss, 'right');
  mono(g, '50 s', rx0 - 12, ry0 - 200, 20, aRight * 0.75, P.gloss, 'right');

  const fsGrow = Math.max(0.25, ramp(f, 1620, 56));
  const rdmaGrow = Math.max(0.25, ramp(f, 1930, 56));
  const barW = 152;
  const fsX = rx0 + 78;
  const rdmaX = rx0 + 322;

  // Bar 1: Filesystem (>100 s, tall matte coral)
  const fsH = 408 * fsGrow;
  matteBox(g, [fsX, ry0 - fsH, barW, fsH], P.coral, aRight, {fillA: 0.84, line: P.white, st: 1.3, main: true});
  ink(g, '>100 s', fsX + barW * 0.5, ry0 - 408 - 28, 30, aRight * ramp(f, 1680, 28), P.coral, 'center', 'anchor', 700);
  ink(g, 'Filesystem', fsX + barW * 0.5, ry0 + 34, 22, aRight, P.white, 'center', 'anchor', 700);

  // Bar 2: RDMA Preloaded Pool (<10 s, razor-compact matte green!)
  const rdmaH = 38 * rdmaGrow;
  matteBox(g, [rdmaX, ry0 - rdmaH, barW, rdmaH], P.green, aRight, {fillA: 0.88, line: P.white, st: 1.3, main: true});
  ink(g, '<10 s', rdmaX + barW * 0.5, ry0 - 38 - 30, 34, aRight * ramp(f, 1985, 28), P.gold, 'center', 'anchor', 700);
  ink(g, 'RDMA Pool', rdmaX + barW * 0.5, ry0 + 34, 22, aRight, P.green, 'center', 'anchor', 700);

  // Crisp sweeping curved drop arrow from >100 s down to <10 s!
  const dropOn = ramp(f, 2060, 44);
  if (dropOn > 0.01) {
    g.bezier(
      [fsX + barW + 10, ry0 - fsH + 20],
      [rdmaX + 35, ry0 - fsH + 20],
      [rdmaX + barW * 0.5, ry0 - 210],
      [rdmaX + barW * 0.5, ry0 - rdmaH - 64],
      P.gold,
      {st: 2.4, a: aRight * dropOn, t: dropOn, arrow: true},
    );
    ink(g, '>10× Faster', rdmaX + barW * 0.5 - 6, ry0 - 256, 24, aRight * dropOn, P.gold, 'center', 'anchor', 700);
  }
};

// ── Scene 11 · delta_hot_switching_and_blocking_fig24_paper (2326f, stable=[1069, 1977]) ──
// WARM #F2F1EC .paper() CARD #2 (Sole paper card in this part — museum-grade clean academic figure!)
export const deltaBlockingPaperFig24: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Warm museum paper sheet with generous >= 60px interior margins (w = 88.3%, h = 84.0% <= 86%).
  g.paper([112, 72, 1696, 748], env);

  // Quiet academic running reference inside top-right paper edge (dark muted ink, NO pill, NO middot!).
  g.text('MiniMax-M4 §6.4.1, Fig 24', 1748, 114, 18, 'source', {
    a: env * 0.72,
    color: P.axis,
    align: 'right',
    font: 'math',
  });

  // Beats synced to realigned 2326f word timings:
  // Fig 24a Normal Mode: @636..942
  // Fig 24b Blocking Mode: @996..1422
  // Delta-Based Expert Hot-Switching (1%–10% deltas, on-chip decompress): @1452..2262
  const sNorm = ramp(f, 610, 34) * fall(f, 975, 36);
  const sBlock = ramp(f, 975, 34) * fall(f, 1445, 36);
  const sDelta = ramp(f, 1445, 36);
  const introA = fall(f, 610, 34) * 0.78;

  const aNorm = env * spot(Math.max(introA, sNorm, sDelta * 0.45), 0.34);
  const aBlock = env * spot(Math.max(introA, sBlock, sDelta * 0.45), 0.34);
  const aDelta = env * spot(Math.max(introA * 0.5, sDelta), 0.34);

  // Crisp academic figure header on paper (dark ink P.bg, zero middots!).
  ink(g, 'Fig 24: Expert Scheduling Modes & Delta Hot-Switching', 174, 116, 26, env * 0.94, P.bg, 'left', 'anchor', 700);

  // Crisp thin horizontal rule separating Upper (Fig 24a/b) and Lower (Delta Hot-Switching).
  g.line([174, 464, 1746, 464], P.axis, 1.0, env * 0.45);
  // Crisp thin vertical separator between Fig 24a and Fig 24b.
  g.line([960, 154, 960, 440], P.axis, 1.0, env * 0.35);

  // ── UPPER LEFT: Fig 24a · Normal Mode (Max-Queue Swap, x = 174..920) ────
  ink(g, '(a) Normal Mode: Max-Queue Swap', 178, 176, 23, aNorm, P.bg, 'left', 'anchor', 700);

  // Clean horizontal candidate queue bars on paper (dark axis + matte bars)
  const qX0 = 290;
  const qGrow = Math.max(0.3, ramp(f, 650, 56));
  const swapArrowA = ramp(f, 770, 40);

  // Active expert queue (short)
  ink(g, 'Active', 274, 246, 21, aNorm, P.blue, 'right', 'anchor', 700);
  matteBox(g, [qX0, 224, 165, 40], P.blue, aNorm, {fillA: 0.88, line: P.bg, st: 1.2, main: true});
  ink(g, 'Low Queue', qX0 + 180, 246, 20, aNorm * 0.82, P.bg, 'left');

  // Waiting expert queue (tall — substantially outgrows active!)
  ink(g, 'Waiting', 274, 328, 21, aNorm, P.orange, 'right', 'anchor', 700);
  matteBox(g, [qX0, 306, 470 * qGrow, 40], P.orange, aNorm, {fillA: 0.88, line: P.bg, st: 1.2, main: true});

  // Swap threshold vertical dashed hairline
  const threshX = qX0 + 328;
  g.line([threshX, 210, threshX, 362], P.coral, 1.4, aNorm * 0.8, false, false, true);
  ink(g, 'Swap Threshold', threshX, 386, 20, aNorm * 0.85, P.coral);

  // Crisp swap relation formula on paper in dark ink
  tex(g, `${col(P.orange, 'Q_{\\text{wait}}')} \\gg ${col(P.blue, 'Q_{\\text{active}}')}`, 600, 424, 26, {
    a: aNorm * mix(0.45, 1, swapArrowA),
    color: P.bg,
    write: 1,
  });

  // ── UPPER RIGHT: Fig 24b · Blocking Mode (Preemptive FIFO Unblock, x=1000..1746) ──
  ink(g, '(b) Blocking Mode: Preemptive FIFO Unblock', 1004, 176, 23, aBlock, P.bg, 'left', 'anchor', 700);

  // Mini Windowed FIFO strip on paper: Head trajectory blocked on Expert E_h!
  const bX0 = 1018;
  const unblockU = ramp(f, 1295, 56);
  const blockedLblA = aBlock * fall(f, 1290, 24); // reaches 0 at f=1314
  const unblockedLblA = aBlock * ramp(f, 1326, 24); // starts at f=1326 (12f clean gap — ZERO overlap!)
  const headW = 450;

  // Head-of-Window bar smoothly cross-fading coral (blocked) -> green (unblocked!)
  blendBox(g, [bX0, 222, headW, 42], P.coral, P.green, unblockU, aBlock, {
    fillA: 0.88,
    line: P.bg,
    st: 1.3,
    main: true,
  });
  ink(g, 'Head-of-Window (Blocked)', bX0 + headW * 0.5, 244, 20, blockedLblA, P.white, 'center', 'anchor', 700);
  ink(g, 'Head Unblocked', bX0 + headW * 0.5, 244, 20, unblockedLblA, P.bg, 'center', 'anchor', 700);

  // Thin dark-coral highlight frame around head bar
  surround(g, [bX0 - 6, 216, headW + 12, 54], P.coral, aBlock * (1 - unblockU * 0.7), 1.5, false, true);

  // Other waiting FIFO bars beneath
  for (let i = 0; i < 3; i++) {
    const wy = 282 + i * 31;
    matteBox(g, [bX0, wy, 285 + i * 40, 21], P.blue, aBlock * mix(0.45, 0.85, unblockU), {
      fillA: 0.72,
      line: P.bg,
      st: 1.0,
      main: false,
    });
  }

  // Right-side Expert Node switching straight to E_h
  const exX = 1545;
  const exW = 190;
  blendBox(g, [exX, 236, exW, 114], P.axis, P.green, unblockU, aBlock, {
    fillA: 0.86,
    line: P.bg,
    st: 1.35,
    main: true,
  });
  ink(g, 'Expert Node', exX + exW * 0.5, 274, 21, aBlock, P.bg, 'center', 'anchor', 700);
  tex(g, `${col(P.bg, 'E_h')}`, exX + exW * 0.5, 316, 28, {a: aBlock, color: P.bg, write: 1});

  // Preemptive override arrow
  const preOn = ramp(f, 1040, 44);
  if (preOn > 0.01) {
    g.line([bX0 + headW + 12, 243, exX - 8, 282], P.coral, 2.2, aBlock * preOn, true);
    ink(g, 'Preempt', 1508, 222, 20, aBlock * preOn, P.coral, 'center', 'anchor', 700);
  }
  ink(g, 'Pipeline Unblocked', 1375, 422, 21, aBlock * mix(0.4, 1, unblockU), P.green, 'center', 'anchor', 700);

  // ── LOWER HALF: Delta-Based Expert Hot-Switching (y = 488..792) ─────────
  ink(g, 'Delta-Based Expert Hot-Switching', 178, 504, 24, aDelta, P.bg, 'left', 'anchor', 700);
  ink(g, '增量专家热切换', 1742, 504, 20, aDelta * 0.78, P.axis, 'right');

  // Clean dark-ink LaTeX equation centered on paper (write 1540..1590: 0 at stable=1069, 1 at stable=1977!)
  const deltaWrite = ramp(f, 1540, 50);
  if (deltaWrite > 0.004) {
    tex(
      g,
      `${col(P.bg, 'W_k = ')}${col(P.blue, 'W_{\\text{base}}')}${col(P.bg, ' + \\mathrm{Decomp}(')}${col(P.orange, '\\Delta W_k')}${col(P.bg, ')')}`,
      960,
      562,
      37,
      {a: aDelta, color: P.bg, write: deltaWrite},
    );
  }

  // Visual proportional slab equation directly beneath (y = 626..722)
  const dy = 626;
  const dh = 92;

  // 1. Shared Base Checkpoint (100% resident on HBM)
  matteBox(g, [186, dy, 422, dh], P.blue, aDelta, {fillA: 0.88, line: P.bg, st: 1.4, main: true});
  ink(g, 'Shared Base Checkpoint', 397, dy + 34, 23, aDelta, P.white, 'center', 'anchor', 700);
  ink(g, '100% Resident on HBM', 397, dy + 66, 20, aDelta * 0.92, P.white);

  // Plus sign
  ink(g, '+', 658, dy + 46, 36, aDelta, P.bg, 'center', 'anchor', 700);

  // 2. Tiny compressed Delta chip (1%–10% size!) + RDMA fetch arrow
  const chipX = 712;
  const chipW = 62;
  matteBox(g, [chipX, dy + 14, chipW, dh - 28], P.orange, aDelta, {fillA: 0.92, line: P.bg, st: 1.4, main: true});
  ink(g, '1%–10% Delta', chipX + chipW * 0.5, dy + dh + 26, 21, aDelta, P.orange, 'center', 'anchor', 700);
  tex(g, `${col(P.white, '\\Delta')}`, chipX + chipW * 0.5, dy + dh * 0.5, 26, {a: aDelta, color: P.white, write: 1});

  const rdmaPath: XY[] = [
    [chipX + chipW + 10, dy + dh * 0.5],
    [986, dy + dh * 0.5],
  ];
  g.line([rdmaPath[0][0], rdmaPath[0][1], rdmaPath[1][0], rdmaPath[1][1]], P.orange, 2.2, aDelta, true);
  matteDot(g, rdmaPath, cycle(f, 72, 0.2), P.orange, aDelta, 5.0);
  ink(g, 'RDMA Fetch', 880, dy + 22, 20, aDelta, P.bg, 'center', 'anchor', 700);

  // 3. On-Chip Decompress block
  matteBox(g, [998, dy, 268, dh], P.green, aDelta, {fillA: 0.88, line: P.bg, st: 1.4, main: true});
  ink(g, 'On-Chip Decompress', 1132, dy + 34, 22, aDelta, P.bg, 'center', 'anchor', 700);
  ink(g, '加速器就地解压合成', 1132, dy + 66, 20, aDelta * 0.92, P.bg);

  // Arrow -> Active Expert W_k
  g.line([1274, dy + dh * 0.5, 1364, dy + dh * 0.5], P.bg, 2.2, aDelta, true);

  // 4. Target Active Expert W_k
  matteBox(g, [1374, dy, 358, dh], P.purple, aDelta, {fillA: 0.86, line: P.bg, st: 1.4, main: true});
  ink(g, 'Active Expert Weights', 1553, dy + 34, 23, aDelta, P.white, 'center', 'anchor', 700);
  tex(g, `${col(P.white, 'W_k')}`, 1553, dy + 66, 26, {a: aDelta, color: P.white, write: 1});
};

// ── Scene 12 · scheduling_to_bidirectional_coopt_bridge (2197f, stable=[1029, 1867]) ──
// ZERO explicit chapter/part/act transition labels — pure causal evolution from Role Allocation -> Bidirectional Artifacts!
export const bidirectionalCooptBridge: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // Beats:
  // Separate phases sharing hardware leaves performance on the table: @576..918
  // Both sides operate on exact same trajectories: @990..1116
  // 4 structural artifacts:
  //   1. prefix call trees @1332
  //   2. expert routing heatmaps @1434
  //   3. speculative draft rejections @1536
  //   4. vision embeddings @1656
  // Bidirectional co-optimization, fault tolerance, AFlow: @1830..2136
  const wallFade = fall(f, 900, 36); // reaches 0 at f=936
  const cooptOn = ramp(f, 952, 44); // starts at f=952 (16f clean gap!)
  const art1On = ramp(f, 1320, 38);
  const art2On = ramp(f, 1425, 38);
  const art3On = ramp(f, 1535, 38);
  const art4On = ramp(f, 1650, 38);
  const returnOn = ramp(f, 1830, 52);

  // ── Two Clean Opposite Matte Monolith Nodes (Rollout <-> Trainer) ──────
  const nodeY = 235;
  const nodeH = 420;
  const nodeW = 265;
  const lx = 145;
  const rx = 1510;

  matteBox(g, [lx, nodeY, nodeW, nodeH], P.cyan, env, {fillA: 0.84, line: P.white, st: 1.5, main: true});
  ink(g, 'Rollout', lx + nodeW * 0.5, nodeY + 185, 32, env, P.bg, 'center', 'anchor', 700);
  ink(g, '轨迹采样', lx + nodeW * 0.5, nodeY + 230, 22, env * 0.9, P.bg);

  matteBox(g, [rx, nodeY, nodeW, nodeH], P.orange, env, {fillA: 0.84, line: P.white, st: 1.5, main: true});
  ink(g, 'Trainer', rx + nodeW * 0.5, nodeY + 185, 32, env, P.bg, 'center', 'anchor', 700);
  ink(g, '策略优化', rx + nodeW * 0.5, nodeY + 230, 22, env * 0.9, P.bg);

  // Early "Separate Phases" dashed barrier cleanly dissolving before co-optimization header enters!
  if (wallFade > 0.01) {
    g.line([960, 175, 960, 710], P.axis, 1.6, env * wallFade * 0.78, false, false, true);
    ink(g, 'Separate Phases', 960, 114, 26, env * wallFade * 0.92, P.gloss, 'center', 'anchor', 700);
    ink(g, '分离阶段共享硬件', 960, 148, 20, env * wallFade * 0.76, P.gloss);
  }
  if (cooptOn > 0.01) {
    ink(g, 'Same Trajectories, Shared Structural Artifacts', 960, 114, 27, env * cooptOn, P.white, 'center', 'anchor', 700);
  }

  // ── 4 Crisp Geometric Artifacts Flowing Across Pure Black (y = 225, 365, 505, 645) ──
  // Tracks break cleanly around each geometric motif, and labels sit 26px ABOVE / BELOW the line (ZERO line-thru!).
  const xStart = lx + nodeW + 24;
  const xEnd = rx - 24;
  const cx = 960;
  const iconLeft = cx - 140;
  const iconRight = cx + 40;

  const track = (y: number, colT: string, aTrack: number, phaseOffset: number) => {
    g.line([xStart, y, iconLeft, y], colT, 1.6, aTrack * 0.78, false);
    g.line([iconRight, y, xEnd, y], colT, 1.6, aTrack * 0.78, true);
    matteDot(
      g,
      [
        [xStart, y],
        [iconLeft, y],
      ],
      cycle(f, 82, phaseOffset),
      colT,
      aTrack,
      4.8,
    );
    matteDot(
      g,
      [
        [iconRight, y],
        [xEnd, y],
      ],
      cycle(f, 92, (phaseOffset + 0.5) % 1),
      colT,
      aTrack,
      4.8,
    );
  };

  // Artifact 1 (y = 225): Prefix Call Tree (crisp branching trie motif!)
  const a1 = env * mix(0.24, 1, art1On);
  track(225, P.cyan, a1, 0.0);
  const tRoot: XY = [cx - 115, 225];
  const tM1: XY = [cx - 45, 196];
  const tM2: XY = [cx - 45, 254];
  const tL1: XY = [cx + 25, 182];
  const tL2: XY = [cx + 25, 212];
  const tL3: XY = [cx + 25, 254];
  for (const [pA, pB] of [
    [tRoot, tM1],
    [tRoot, tM2],
    [tM1, tL1],
    [tM1, tL2],
    [tM2, tL3],
  ]) {
    g.line([pA[0], pA[1], pB[0], pB[1]], P.cyan, 1.8, a1);
  }
  for (const [nx, ny] of [tRoot, tM1, tM2, tL1, tL2, tL3]) {
    g.dot(nx, ny, 6.2, P.cyan, a1, true);
    g.dot(nx, ny, 2.4, P.white, a1);
  }
  ink(g, 'Prefix Trees', cx + 58, 198, 22, a1, P.cyan, 'left', 'anchor', 700);
  ink(g, '前缀调用树', cx + 58, 252, 20, a1 * 0.85, P.gloss, 'left');

  // Artifact 2 (y = 365): Expert Routing Heatmap (crisp 5x3 matte grid!)
  const a2 = env * mix(0.24, 1, art2On);
  track(365, P.magenta, a2, 0.25);
  const hmX = cx - 122;
  const hmY = 335;
  const heatVals = [
    [0.92, 0.22, 0.68, 0.16, 0.45],
    [0.18, 0.88, 0.25, 0.74, 0.2],
    [0.54, 0.28, 0.16, 0.34, 0.94],
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      matteBox(g, [hmX + c * 28, hmY + r * 20, 24, 16], P.magenta, a2 * heatVals[r][c], {
        fillA: 0.9,
        line: P.white,
        st: 0.8,
        main: true,
      });
    }
  }
  ink(g, 'Token Routes', cx + 58, 338, 22, a2, P.magenta, 'left', 'anchor', 700);
  ink(g, '专家路由热图', cx + 58, 392, 20, a2 * 0.85, P.gloss, 'left');

  // Artifact 3 (y = 505): Speculative Draft Anchors (4 accepted green tiles + 1 coral rejection anchor!)
  const a3 = env * mix(0.24, 1, art3On);
  track(505, P.gold, a3, 0.5);
  const daX = cx - 126;
  const daY = 488;
  for (let k = 0; k < 5; k++) {
    const isRej = k === 3;
    matteBox(g, [daX + k * 30, daY, 24, 34], isRej ? P.coral : P.green, a3, {
      fillA: 0.86,
      line: P.white,
      st: 1.1,
      main: true,
    });
  }
  surround(g, [daX + 3 * 30 - 4, daY - 4, 32, 42], P.gold, a3, 1.5, false);
  ink(g, 'Draft Anchors', cx + 58, 478, 22, a3, P.gold, 'left', 'anchor', 700);
  ink(g, '投机草稿锚点', cx + 58, 532, 20, a3 * 0.85, P.gloss, 'left');

  // Artifact 4 (y = 645): Cached Vision Embeddings (4 image patches folding into compact vector!)
  const a4 = env * mix(0.24, 1, art4On);
  track(645, P.green, a4, 0.75);
  const veX = cx - 118;
  const veY = 621;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      matteBox(g, [veX + c * 26, veY + r * 26, 22, 22], P.lightCyan, a4, {
        fillA: 0.84,
        line: P.white,
        st: 1.0,
        main: true,
      });
    }
  }
  g.line([veX + 56, 645, veX + 86, 645], P.white, 1.6, a4, true);
  matteBox(g, [veX + 94, 631, 48, 28], P.green, a4, {fillA: 0.86, line: P.white, st: 1.15, main: true});
  ink(g, 'Vision Embeds', cx + 58, 618, 22, a4, P.green, 'left', 'anchor', 700);
  ink(g, '视觉嵌入缓存', cx + 58, 672, 20, a4 * 0.85, P.gloss, 'left');

  // ── Lower Sweeping Bidirectional Return Arc (Trainer -> Rollout) ────────
  if (returnOn > 0.01) {
    const retP0: XY = [rx + nodeW * 0.5, nodeY + nodeH + 8];
    const retC1: XY = [rx + nodeW * 0.5, 792];
    const retC2: XY = [lx + nodeW * 0.5, 792];
    const retP1: XY = [lx + nodeW * 0.5, nodeY + nodeH + 8];
    g.bezier(retP0, retC1, retC2, retP1, P.gold, {
      st: 2.4,
      a: env * returnOn,
      t: returnOn,
      arrow: true,
      main: true,
    });
    ink(g, 'Bidirectional Co-Optimization   /   Fault Tolerance   /   AFlow', 960, 816, 23, env * returnOn, P.gold, 'center', 'anchor', 700);
  }
};
