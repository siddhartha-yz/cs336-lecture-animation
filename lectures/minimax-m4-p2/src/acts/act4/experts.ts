// Forge Post-Training Infra (Part 1) · Scenes 9–12:
// 9.  checkpoint_service_unified_plane (luminous dual-tone 3D storage tiers + beveled edges)
// 10. mopd_40_experts_time_multiplex_fig23 (jewel-gradient >40-expert multiplex tiles & swap drop)
// 11. delta_hot_switching_and_blocking_fig24_paper (Warm #F2F1EC .paper() Card #2 — crisp & archival)
// 12. scheduling_to_bidirectional_coopt_bridge (ZERO chapter/act meta-text!)
// Refined 3Blue1Brown Cinema aesthetic on #000000 (and archival #F2F1EC on Scene 11).
import {drawSurfaces3D, makeCam3D} from '../../cinema3d';
import {
  JEWEL,
  P,
  PAPER_INK,
  along,
  axesGrid,
  bez,
  cite,
  clamp,
  col,
  cycle,
  fall,
  heroDot,
  ink,
  jewelBox,
  matteBox,
  matteDot,
  mix,
  mono,
  ortho,
  ramp,
  spot,
  surround,
  tex,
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

  // Subtle living 3D camera over the 3 stacked dual-tone storage planes (generous clearance above y=816 caption!).
  const cam = makeCam3D({
    yaw: -0.58 + 0.045 * Math.sin(f / 260),
    pitch: 0.44,
    dist: 6.3,
    cx: 960,
    cy: 446,
    scale: 920,
  });

  // Painter-sorted 3 luminous dual-tone gradient 3D storage planes (bottom=FS, mid=DRAM+SSD, top=HBM).
  drawSurfaces3D(g, cam, [
    {
      fn: () => -1.05,
      uRange: [-1.55, 1.55],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 7,
        nv: 5,
        color: P.blue,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.85,
        a: aFS * 0.52,
        shadeStrength: 0.28,
        yMaxScreen: 855,
      },
    },
    {
      fn: () => 0.0,
      uRange: [-1.32, 1.32],
      vRange: [-0.98, 0.98],
      opts: {
        nu: 7,
        nv: 5,
        color: P.lightCyan,
        color2: P.blue,
        wireColor: P.white,
        wireSt: 0.9,
        a: aPool * 0.6,
        shadeStrength: 0.28,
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
        color2: P.blue,
        wireColor: P.white,
        wireSt: 0.95,
        a: aHBM * 0.68,
        shadeStrength: 0.28,
        yMaxScreen: 855,
      },
    },
  ]);

  // Sculpted 3D slab bevel skirts + crisp 4-corner perimeter outline on each 3D tier (zero interior crosshairs!).
  const pr3 = (ux: number, uy: number, uz: number): XY => {
    const p = cam.project([ux, uy, uz]);
    return [p.x, p.y];
  };
  const tierSlabEdge = (rx3: number, ry3: number, z3: number, fill: string, fill2: string, aTier: number) => {
    const dz = 0.14;
    // Front-left skirt (v = -ry3) & front-right skirt (u = +rx3) facing the camera at yaw ~ -0.58.
    g.poly(
      [pr3(-rx3, -ry3, z3), pr3(rx3, -ry3, z3), pr3(rx3, -ry3, z3 - dz), pr3(-rx3, -ry3, z3 - dz)],
      {fill, fill2, line: P.white, st: 0.95, a: aTier * 0.85, fillAlpha: 0.64, main: false},
    );
    g.poly(
      [pr3(rx3, -ry3, z3), pr3(rx3, ry3, z3), pr3(rx3, ry3, z3 - dz), pr3(rx3, -ry3, z3 - dz)],
      {fill: fill2, fill2: P.bg, line: P.white, st: 0.95, a: aTier * 0.78, fillAlpha: 0.58, main: false},
    );
    const corners: XY[] = [
      pr3(-rx3, -ry3, z3),
      pr3(rx3, -ry3, z3),
      pr3(rx3, ry3, z3),
      pr3(-rx3, ry3, z3),
      pr3(-rx3, -ry3, z3),
    ];
    g.path(corners, P.white, 1.35, aTier * 0.9, true);
  };
  tierSlabEdge(1.55, 1.15, -1.05, P.blue, P.purple, aFS);
  tierSlabEdge(1.32, 0.98, 0.0, P.lightCyan, P.blue, aPool);
  tierSlabEdge(1.08, 0.82, 1.05, P.green, P.blue, aHBM);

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

  // Crisp gold-trimmed Format Converter hub with top luminous gold->orange bar.
  matteBox(g, [pMid.x - hubW * 0.5, pMid.y - hubH * 0.5, hubW, hubH], P.bg, aConv, {
    fillA: 0.96,
    line: P.gold,
    st: 2.0,
    main: true,
  });
  jewelBox(g, [pMid.x - hubW * 0.5 + 2, pMid.y - hubH * 0.5 + 2, hubW - 4, 5], P.gold, P.orange, aConv, {
    dir: 'x',
    fillA: 0.95,
    st: 0,
    main: false,
  });
  ink(g, 'Checkpoint Service', pMid.x, pMid.y - 12, 22, aConv, P.gold, 'center', 'anchor', 700);
  ink(g, 'Format Converter', pMid.x, pMid.y + 19, 20, aConv * 0.92, P.white);

  // Top centered concise label (pure English, ultra-sparse).
  ink(g, 'Unified Checkpoint Service', 960, 96, 28, env * 0.94, P.white, 'center', 'anchor', 700);

  // ── Left Endpoint: Trainer (x = 125..365) ───────────────────────────────
  const aEnd = env * mix(0.65, 1, Math.max(mismatchBeat, convBeat));
  jewelBox(g, [130, 355, 225, 165], P.orange, P.coral, aEnd, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, 'Trainer', 242, 418, 26, aEnd, P.bg, 'center', 'anchor', 700);
  ink(g, 'TP / PP / EP', 242, 456, 20, aEnd * 0.9, P.bg);

  // ── Right Endpoints: Rollout & OPD Experts (x = 1565..1795) ─────────────
  jewelBox(g, [1565, 225, 225, 126], P.lightCyan, P.blue, aEnd, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, 'Rollout', 1678, 274, 25, aEnd, P.bg, 'center', 'anchor', 700);
  ink(g, 'Inference Layout', 1678, 310, 20, aEnd * 0.9, P.bg);

  jewelBox(g, [1565, 525, 225, 126], P.purple, P.magenta, aEnd, {
    dir: 'y',
    fillA: 0.86,
    line: P.white,
    st: 1.2,
    main: true,
  });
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

  // Travelling weight packets (2 restrained heroDots glow=6 + 3 matteDots).
  if (unifiedOn > 0.02) {
    heroDot(g, pIn, cycle(f, 84, 0.0), P.orange, env * unifiedOn, 5.4, 6);
    heroDot(g, pOutTop, cycle(f, 92, 0.3), P.cyan, env * unifiedOn, 5.4, 6);
    matteDot(g, pOutBot, cycle(f, 92, 0.7), P.magenta, env * unifiedOn, 4.8);
    matteDot(g, [[pBot.x, pBot.y], [pMid.x, hubBot]], cycle(f, 88, 0.25), P.gold, env * unifiedOn, 4.6);
    matteDot(g, [[pMid.x, hubTop], [pTop.x, pTop.y]], cycle(f, 88, 0.75), P.gold, env * unifiedOn, 4.6);
  }

  // Quiet bottom caption when incompatible layouts are mentioned (@744..1060), zero middots!
  ink(g, 'Incompatible Tensor Layouts', 960, 816, 22, env * mismatchBeat, P.coral, 'center', 'anchor', 700);
  ink(g, 'Weight Sync  /  Expert Swap  /  Recovery Pull', 960, 816, 22, env * ramp(f, 1840, 38), P.lightCyan);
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

  // 24 luminous jewel-gradient Zipf bars representing >40 skewed experts.
  const nBars = 24;
  const stepX = (hW - 44) / nBars;
  const bw = stepX - 7;
  const growH = Math.max(0.25, ramp(f, 180, 68));

  for (let i = 0; i < nBars; i++) {
    const bx = hx0 + 22 + i * stepX;
    const frac = 0.94 / Math.pow(i + 1, 0.86);
    const bh = Math.max(12, hH * frac * growH);
    const pairBar = i < 3 ? JEWEL.purple : i < 8 ? JEWEL.cyan : JEWEL.deepBlue;

    // Dedicated pool idle silicon waste rectangle above short tail bars (@740..1140)!
    if (idleOn > 0.01 && i >= 3) {
      const capH = hH * 0.78;
      g.rect([bx, hy0 - capH, bw, capH - bh], P.coral, 1.15, aLeft * idleOn * 0.65, false, true);
    }

    jewelBox(g, [bx, hy0 - bh, bw, bh], pairBar[0], pairBar[1], aLeft, {
      dir: 'y',
      fillA: 0.88,
      line: P.white,
      st: 1.0,
      main: true,
    });
  }
  ink(g, 'E1', hx0 + 22 + bw * 0.5, hy0 + 24, 20, aLeft * 0.85, P.magenta);
  ink(g, '… 40+ Experts', hx0 + hW - 14, hy0 + 24, 20, aLeft * 0.85, P.gloss, 'right');

  // Idle Silicon callout during dedicated-pool beat (@740..1140)
  if (idleOn > 0.01) {
    ink(g, 'Idle Dedicated Silicon', hx0 + hW * 0.62, hy0 - hH * 0.49, 24, aLeft * idleOn, P.coral, 'center', 'anchor', 700);
  }

  // Compact Time-Multiplexed Shared Expert Pool ribbon below histogram (y = 604..682)
  const muxY = 604;
  const muxH = 78;
  const muxX = hx0 + 22;
  const muxW = hW - 44;
  const slots: readonly [string, number, readonly [string, string], boolean][] = [
    ['E1', 0.22, JEWEL.purple, true],
    ['E2', 0.16, JEWEL.purple, true],
    ['E3', 0.13, JEWEL.magenta, true],
    ['E4–E8', 0.19, JEWEL.cyan, false],
    ['E9–E22', 0.16, JEWEL.deepBlue, true],
    ['E23–E40+', 0.14, JEWEL.teal, false],
  ];
  let curX = muxX;
  for (const [sLbl, sFrac, sPair, whiteInk] of slots) {
    const sw = muxW * sFrac;
    jewelBox(g, [curX, muxY, sw - 4, muxH], sPair[0], sPair[1], aLeft * mix(0.26, 1, muxOn), {
      dir: 'y',
      fillA: 0.88,
      line: P.white,
      st: 1.15,
      main: true,
    });
    ink(g, sLbl, curX + (sw - 4) * 0.5, muxY + muxH * 0.52, 20, aLeft * mix(0.3, 1, muxOn), whiteInk ? P.white : P.bg, 'center', 'anchor', 700);
    curX += sw;
  }
  surround(g, [muxX - 6, muxY - 6, muxW + 8, muxH + 12], P.gold, aLeft * muxOn * fall(f, 1510, 40) * 0.85, 1.5, false);
  ink(g, 'Time-Multiplexed Shared Pool', hCx, muxY + muxH + 38, 23, aLeft * mix(0.38, 1, muxOn), P.green, 'center', 'anchor', 700);

  // ── RIGHT APPARATUS: Dramatic 2-Bar 3T Weight Swap Latency Drop (x=1245..1795) ──
  const rx0 = 1245;
  const rW = 550;
  const ry0 = 682;
  const rH = 445;
  const rCx = rx0 + rW * 0.5;

  ink(g, '3T Weight Swap Latency', rCx, 112, 27, aRight, P.white, 'center', 'anchor', 700);

  axesGrid(g, rx0, ry0, rW, rH, 4, aRight);
  mono(g, '100 s', rx0 - 12, ry0 - 400, 20, aRight * 0.75, P.gloss, 'right');
  mono(g, '50 s', rx0 - 12, ry0 - 200, 20, aRight * 0.75, P.gloss, 'right');

  const fsGrow = Math.max(0.25, ramp(f, 1620, 56));
  const rdmaGrow = Math.max(0.25, ramp(f, 1930, 56));
  const barW = 152;
  const fsX = rx0 + 78;
  const rdmaX = rx0 + 322;

  // Bar 1: Filesystem (>100 s, tall jewel coral->orange)
  const fsH = 408 * fsGrow;
  jewelBox(g, [fsX, ry0 - fsH, barW, fsH], P.coral, P.orange, aRight, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, '>100 s', fsX + barW * 0.5, ry0 - 408 - 28, 30, aRight * ramp(f, 1680, 28), P.coral, 'center', 'anchor', 700);
  ink(g, 'Filesystem', fsX + barW * 0.5, ry0 + 34, 22, aRight, P.white, 'center', 'anchor', 700);

  // Bar 2: RDMA Preloaded Pool (<10 s, razor-compact jewel green->blue!)
  const rdmaH = 38 * rdmaGrow;
  jewelBox(g, [rdmaX, ry0 - rdmaH, barW, rdmaH], P.green, P.blue, aRight, {
    dir: 'y',
    fillA: 0.9,
    line: P.white,
    st: 1.2,
    main: true,
  });
  ink(g, '<10 s', rdmaX + barW * 0.5, ry0 - 38 - 30, 34, aRight * ramp(f, 1985, 28), P.gold, 'center', 'anchor', 700);
  ink(g, 'RDMA Pool', rdmaX + barW * 0.5, ry0 + 34, 22, aRight, P.green, 'center', 'anchor', 700);

  // Crisp sweeping curved drop arrow from >100 s down to <10 s + restrained Hero Dot #1 (glow=6)!
  const dropOn = ramp(f, 2060, 44);
  if (dropOn > 0.01) {
    const dp0: XY = [fsX + barW + 10, ry0 - fsH + 20];
    const dc1: XY = [rdmaX + 35, ry0 - fsH + 20];
    const dc2: XY = [rdmaX + barW * 0.5, ry0 - 210];
    const dp1: XY = [rdmaX + barW * 0.5, ry0 - rdmaH - 64];
    g.bezier(dp0, dc1, dc2, dp1, P.gold, {st: 2.4, a: aRight * dropOn, t: dropOn, arrow: true});
    if (dropOn > 0.5) {
      const dropPts: XY[] = Array.from({length: 25}, (_, i) => bez(dp0, dc1, dc2, dp1, i / 24));
      heroDot(g, dropPts, cycle(f, 88, 0.2), P.gold, aRight * dropOn, 5.2, 6);
    }
    ink(g, '>10× Faster', rdmaX + barW * 0.5 - 6, ry0 - 256, 24, aRight * dropOn, P.gold, 'center', 'anchor', 700);
  }
};

// ── Scene 11 · delta_hot_switching_and_blocking_fig24_paper (2326f, stable=[1069, 1977]) ──
// 300gsm Archival Cotton Paper + Watercolor Wash + Fountain-Pen Ink (ZERO P.white text on paper!)
export const deltaBlockingPaperFig24: Draw = (g, b) => {
  const f = b.frame;
  const env = b.intro(0.45);
  if (env <= 0.002) return;

  // 300gsm Arches warm cotton rag sheet with generous >= 60px interior margins (w = 88.3%, h = 84.0% <= 86%).
  g.paper([112, 72, 1696, 748], env, 411);

  // Quiet academic running reference inside top-right paper edge (archival sepia ink).
  g.text('MiniMax-M4 §6.4.1, Fig 24', 1746, 114, 18, 'source', {
    a: env * 0.85,
    color: PAPER_INK.sepia,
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

  // Crisp academic figure header on paper in deep archival carbon fountain-pen ink.
  ink(g, 'Fig 24: Expert Scheduling Modes & Delta Hot-Switching', 174, 114, 26, env * 0.96, PAPER_INK.carbon, 'left', 'anchor', 700);

  // Authentic booktabs double top rule & single mid rule + subtle vertical fountain-pen divider.
  g.booktabsRule(174, 1746, 140, PAPER_INK.carbon, {a: env * 0.88, t: b.intro(0.55), double: true, seed: 411});
  g.booktabsRule(174, 1746, 464, PAPER_INK.faintRule, {a: env * 0.76, t: b.intro(0.6), double: false, seed: 412});
  g.inkLine([960, 162, 960, 444], PAPER_INK.faintRule, {
    st: 1.25,
    a: env * 0.58,
    wobble: 0.4,
    wetTip: false,
    seed: 413,
  });

  // ── UPPER LEFT: Fig 24a · Normal Mode (Max-Queue Swap, x = 174..920) ────
  ink(g, '(a) Normal Mode: Max-Queue Swap', 178, 178, 23, aNorm, PAPER_INK.carbon, 'left', 'anchor', 700);

  const qX0 = 290;
  const qGrow = Math.max(0.3, ramp(f, 650, 56));
  const swapArrowA = ramp(f, 770, 40);

  // Active expert queue (short Prussian watercolor wash + crisp archival ink outline)
  ink(g, 'Active', 274, 246, 21, aNorm, PAPER_INK.prussian, 'right', 'anchor', 700);
  g.watercolor([qX0, 224, 165, 40], PAPER_INK.prussianWash, {a: aNorm, t: 1, style: 'wash', seed: 421, main: true});
  g.rect([qX0, 224, 165, 40], PAPER_INK.prussian, 1.35, aNorm * 0.88, true);
  ink(g, 'Low Queue', qX0 + 180, 246, 20, aNorm * 0.88, PAPER_INK.sepia, 'left');

  // Waiting expert queue (tall Ochre watercolor wash — outgrows active!)
  ink(g, 'Waiting', 274, 328, 21, aNorm, PAPER_INK.ochre, 'right', 'anchor', 700);
  const waitW = 470 * qGrow;
  g.watercolor([qX0, 306, waitW, 40], PAPER_INK.ochreWash, {a: aNorm, t: 1, style: 'wash', seed: 422, main: true});
  g.rect([qX0, 306, waitW, 40], PAPER_INK.ochre, 1.35, aNorm * 0.88, true);

  // Swap threshold vertical dashed fountain-pen line
  const threshX = qX0 + 328;
  g.inkLine([threshX, 208, threshX, 362], PAPER_INK.vermilion, {
    st: 1.5,
    a: aNorm * 0.88,
    dashed: true,
    wobble: 0.35,
    wetTip: false,
    seed: 423,
  });
  ink(g, 'Swap Threshold', threshX, 386, 20, aNorm * 0.92, PAPER_INK.vermilion);

  // Crisp swap relation formula on paper in fountain-pen ink + subtle gold watercolor underline
  const eqNormA = aNorm * mix(0.48, 1, swapArrowA);
  g.watercolor([500, 434, 200, 8], PAPER_INK.goldWash, {a: eqNormA * 0.85, t: Math.max(0.2, swapArrowA), style: 'underline', seed: 424});
  tex(g, `${col(PAPER_INK.ochre, 'Q_{\\text{wait}}')} \\gg ${col(PAPER_INK.prussian, 'Q_{\\text{active}}')}`, 600, 422, 26, {
    a: eqNormA,
    color: PAPER_INK.carbon,
    write: 1,
    ink: 'fountain',
  });

  // ── UPPER RIGHT: Fig 24b · Blocking Mode (Preemptive FIFO Unblock, x=1000..1746) ──
  ink(g, '(b) Blocking Mode: Preemptive FIFO Unblock', 1004, 178, 23, aBlock, PAPER_INK.carbon, 'left', 'anchor', 700);

  const bX0 = 1018;
  const unblockU = ramp(f, 1295, 56);
  const blockedLblA = aBlock * fall(f, 1290, 24); // reaches 0 at f=1314
  const unblockedLblA = aBlock * ramp(f, 1326, 24); // starts at f=1326 (12f clean gap — ZERO overlap!)
  const headW = 450;

  // Head-of-Window bar smoothly cross-fading vermilion wash (blocked) -> emerald wash (unblocked!)
  if (1 - unblockU > 0.004) {
    g.watercolor([bX0, 222, headW, 42], PAPER_INK.vermilionWash, {
      a: aBlock * (1 - unblockU),
      t: 1,
      style: 'wash',
      seed: 425,
      main: true,
    });
    g.rect([bX0, 222, headW, 42], PAPER_INK.vermilion, 1.4, aBlock * (1 - unblockU) * 0.9, true);
  }
  if (unblockU > 0.004) {
    g.watercolor([bX0, 222, headW, 42], PAPER_INK.emeraldWash, {
      a: aBlock * unblockU,
      t: 1,
      style: 'wash',
      seed: 426,
      main: true,
    });
    g.rect([bX0, 222, headW, 42], PAPER_INK.emerald, 1.4, aBlock * unblockU * 0.9, true);
  }
  ink(g, 'Head-of-Window (Blocked)', bX0 + headW * 0.5, 244, 20, blockedLblA, PAPER_INK.carbon, 'center', 'anchor', 700);
  ink(g, 'Head Unblocked', bX0 + headW * 0.5, 244, 20, unblockedLblA, PAPER_INK.carbon, 'center', 'anchor', 700);

  // Thin archival vermilion dashed callout frame around head bar while blocked
  surround(g, [bX0 - 6, 216, headW + 12, 54], PAPER_INK.vermilion, aBlock * (1 - unblockU * 0.72), 1.4, false, true);

  // Other waiting FIFO bars beneath (subtle Prussian wash)
  for (let i = 0; i < 3; i++) {
    const wy = 282 + i * 31;
    const ww = 285 + i * 40;
    const wa = aBlock * mix(0.48, 0.9, unblockU);
    g.watercolor([bX0, wy, ww, 21], PAPER_INK.prussianWash, {a: wa * 0.85, t: 1, style: 'wash', seed: 427 + i, main: false});
    g.rect([bX0, wy, ww, 21], PAPER_INK.prussian, 1.0, wa * 0.75, false);
  }

  // Right-side Expert Node switching straight to E_h (gold wash -> emerald wash, dark carbon ink)
  const exX = 1545;
  const exW = 190;
  if (1 - unblockU > 0.004) {
    g.watercolor([exX, 236, exW, 114], PAPER_INK.goldWash, {a: aBlock * (1 - unblockU) * 0.72, t: 1, style: 'wash', seed: 431, main: true});
  }
  if (unblockU > 0.004) {
    g.watercolor([exX, 236, exW, 114], PAPER_INK.emeraldWash, {a: aBlock * unblockU, t: 1, style: 'wash', seed: 432, main: true});
  }
  g.rect([exX, 236, exW, 114], PAPER_INK.carbon, 1.4, aBlock * 0.9, true);
  ink(g, 'Expert Node', exX + exW * 0.5, 274, 21, aBlock, PAPER_INK.carbon, 'center', 'anchor', 700);
  tex(g, `${col(PAPER_INK.carbon, 'E_h')}`, exX + exW * 0.5, 316, 28, {
    a: aBlock,
    color: PAPER_INK.carbon,
    write: 1,
    ink: 'fountain',
  });

  // Preemptive override calligraphic arrow
  const preOn = ramp(f, 1040, 44);
  if (preOn > 0.01) {
    g.inkLine([bX0 + headW + 12, 243, exX - 8, 282], PAPER_INK.vermilion, {
      st: 2.2,
      a: aBlock * preOn,
      t: preOn,
      arrow: true,
      seed: 433,
    });
    ink(g, 'Preempt', 1518, 214, 20, aBlock * preOn, PAPER_INK.vermilion, 'center', 'anchor', 700);
  }
  const unblockLblA2 = aBlock * mix(0.42, 1, unblockU);
  g.watercolor([1276, 434, 198, 7], PAPER_INK.emeraldWash, {
    a: unblockLblA2 * 0.85,
    t: Math.max(0.2, unblockU),
    style: 'underline',
    seed: 434,
  });
  ink(g, 'Pipeline Unblocked', 1375, 422, 21, unblockLblA2, PAPER_INK.emerald, 'center', 'anchor', 700);

  // ── LOWER HALF: Delta-Based Expert Hot-Switching (y = 488..792) ─────────
  ink(g, 'Delta-Based Expert Hot-Switching', 178, 504, 24, aDelta, PAPER_INK.carbon, 'left', 'anchor', 700);

  // Clean fountain-pen LaTeX equation centered on paper with soft gold watercolor highlighter wash!
  const deltaWrite = ramp(f, 1540, 50);
  if (deltaWrite > 0.004) {
    g.watercolor([596, 534, 728, 56], PAPER_INK.goldWash, {
      a: aDelta * 0.78,
      t: deltaWrite,
      style: 'wash',
      seed: 440,
    });
    tex(
      g,
      `${col(PAPER_INK.carbon, 'W_k = ')}${col(PAPER_INK.prussian, 'W_{\\text{base}}')}${col(PAPER_INK.carbon, ' + \\mathrm{Decomp}(')}${col(PAPER_INK.ochre, '\\Delta W_k')}${col(PAPER_INK.carbon, ')')}`,
      960,
      562,
      37,
      {a: aDelta, color: PAPER_INK.carbon, write: deltaWrite, ink: 'fountain'},
    );
  }

  // Visual proportional archival watercolor slabs directly beneath (y = 626..718)
  const dy = 626;
  const dh = 92;

  // 1. Shared Base Checkpoint (100% resident on HBM — Prussian wash + carbon ink)
  g.watercolor([186, dy, 422, dh], PAPER_INK.prussianWash, {a: aDelta, t: 1, style: 'wash', seed: 441, main: true});
  g.rect([186, dy, 422, dh], PAPER_INK.prussian, 1.45, aDelta * 0.92, true);
  ink(g, 'Shared Base Checkpoint', 397, dy + 34, 23, aDelta, PAPER_INK.carbon, 'center', 'anchor', 700);
  ink(g, '100% Resident on HBM', 397, dy + 66, 20, aDelta * 0.92, PAPER_INK.prussian);

  // Plus sign in archival carbon ink
  ink(g, '+', 658, dy + 46, 36, aDelta, PAPER_INK.carbon, 'center', 'anchor', 700);

  // 2. Tiny compressed Delta chip (1%–10% size! — Ochre wash + carbon ink)
  const chipX = 712;
  const chipW = 62;
  g.watercolor([chipX, dy + 14, chipW, dh - 28], PAPER_INK.ochreWash, {a: aDelta, t: 1, style: 'wash', seed: 442, main: true});
  g.rect([chipX, dy + 14, chipW, dh - 28], PAPER_INK.ochre, 1.45, aDelta * 0.92, true);
  ink(g, '1%–10% Delta', chipX + chipW * 0.5, dy + dh + 26, 21, aDelta, PAPER_INK.ochre, 'center', 'anchor', 700);
  tex(g, `${col(PAPER_INK.carbon, '\\Delta')}`, chipX + chipW * 0.5, dy + dh * 0.5, 26, {
    a: aDelta,
    color: PAPER_INK.carbon,
    write: 1,
    ink: 'fountain',
  });

  // RDMA Fetch calligraphic arrow + archival ochre ink droplet (zero white dot on paper!)
  const rdmaPath: XY[] = [
    [chipX + chipW + 10, dy + dh * 0.5],
    [986, dy + dh * 0.5],
  ];
  g.inkLine([rdmaPath[0][0], rdmaPath[0][1], rdmaPath[1][0], rdmaPath[1][1]], PAPER_INK.ochre, {
    st: 2.2,
    a: aDelta,
    arrow: true,
    seed: 443,
  });
  const uRdma = cycle(f, 72, 0.2);
  const envRdma = clamp(uRdma / 0.08) * clamp((1 - uRdma) / 0.08) * aDelta;
  if (envRdma > 0.002) {
    const [dx, dpy] = along(rdmaPath, uRdma);
    g.dot(dx, dpy, 5.0, PAPER_INK.ochre, envRdma);
  }
  ink(g, 'RDMA Fetch', 880, dy + 22, 20, aDelta, PAPER_INK.carbon, 'center', 'anchor', 700);

  // 3. On-Chip Decompress block (Emerald wash + carbon ink)
  g.watercolor([998, dy, 268, dh], PAPER_INK.emeraldWash, {a: aDelta, t: 1, style: 'wash', seed: 444, main: true});
  g.rect([998, dy, 268, dh], PAPER_INK.emerald, 1.45, aDelta * 0.92, true);
  ink(g, 'On-Chip Decompress', 1132, dy + 34, 22, aDelta, PAPER_INK.carbon, 'center', 'anchor', 700);
  ink(g, 'In-Place Synthesis', 1132, dy + 66, 20, aDelta * 0.92, PAPER_INK.emerald);

  // Arrow -> Active Expert W_k
  g.inkLine([1274, dy + dh * 0.5, 1364, dy + dh * 0.5], PAPER_INK.carbon, {
    st: 2.2,
    a: aDelta,
    arrow: true,
    seed: 445,
  });

  // 4. Target Active Expert W_k (Iris violet wash + carbon/iris ink)
  g.watercolor([1374, dy, 358, dh], PAPER_INK.irisWash, {a: aDelta, t: 1, style: 'wash', seed: 446, main: true});
  g.rect([1374, dy, 358, dh], PAPER_INK.iris, 1.45, aDelta * 0.92, true);
  ink(g, 'Active Expert Weights', 1553, dy + 34, 23, aDelta, PAPER_INK.carbon, 'center', 'anchor', 700);
  tex(g, `${col(PAPER_INK.iris, 'W_k')}`, 1553, dy + 66, 26, {
    a: aDelta,
    color: PAPER_INK.iris,
    write: 1,
    ink: 'fountain',
  });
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

  // ── Two Luminous Opposite Jewel Monolith Nodes (Rollout <-> Trainer) ───
  const nodeY = 235;
  const nodeH = 420;
  const nodeW = 265;
  const lx = 145;
  const rx = 1510;

  jewelBox(g, [lx, nodeY, nodeW, nodeH], P.lightCyan, P.blue, env, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.3,
    main: true,
  });
  ink(g, 'Rollout', lx + nodeW * 0.5, nodeY + 185, 32, env, P.bg, 'center', 'anchor', 700);
  ink(g, 'Trajectories', lx + nodeW * 0.5, nodeY + 230, 21, env * 0.9, P.bg);

  jewelBox(g, [rx, nodeY, nodeW, nodeH], P.orange, P.coral, env, {
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.3,
    main: true,
  });
  ink(g, 'Trainer', rx + nodeW * 0.5, nodeY + 185, 32, env, P.bg, 'center', 'anchor', 700);
  ink(g, 'Optimization', rx + nodeW * 0.5, nodeY + 230, 21, env * 0.9, P.bg);

  // Early "Separate Phases" dashed barrier cleanly dissolving before co-optimization header enters!
  if (wallFade > 0.01) {
    g.line([960, 175, 960, 710], P.axis, 1.6, env * wallFade * 0.78, false, false, true);
    ink(g, 'Separate Phases', 960, 122, 27, env * wallFade * 0.92, P.gloss, 'center', 'anchor', 700);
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

  const track = (y: number, colT: string, aTrack: number, phaseOffset: number, isHero = false) => {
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
      4.6,
    );
    if (isHero) {
      heroDot(
        g,
        [
          [iconRight, y],
          [xEnd, y],
        ],
        cycle(f, 92, (phaseOffset + 0.5) % 1),
        colT,
        aTrack,
        5.2,
        6,
      );
    } else {
      matteDot(
        g,
        [
          [iconRight, y],
          [xEnd, y],
        ],
        cycle(f, 92, (phaseOffset + 0.5) % 1),
        colT,
        aTrack,
        4.6,
      );
    }
  };

  // Artifact 1 (y = 225): Prefix Call Tree (crisp branching trie motif + Hero Dot #1!)
  const a1 = env * mix(0.24, 1, art1On);
  track(225, P.cyan, a1, 0.0, true);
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
  ink(g, 'Prefix Trees', cx + 58, 198, 23, a1, P.cyan, 'left', 'anchor', 700);

  // Artifact 2 (y = 365): Expert Routing Heatmap (crisp 5x3 luminous jewel grid!)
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
      jewelBox(g, [hmX + c * 28, hmY + r * 20, 24, 16], P.purple, P.magenta, a2 * heatVals[r][c], {
        dir: 'y',
        fillA: 0.92,
        line: P.white,
        st: 0.8,
        main: true,
      });
    }
  }
  ink(g, 'Token Routes', cx + 58, 338, 23, a2, P.magenta, 'left', 'anchor', 700);

  // Artifact 3 (y = 505): Speculative Draft Anchors (4 accepted jewel teal tiles + 1 coral rejection anchor!)
  const a3 = env * mix(0.24, 1, art3On);
  track(505, P.gold, a3, 0.5);
  const daX = cx - 126;
  const daY = 488;
  for (let k = 0; k < 5; k++) {
    const isRej = k === 3;
    jewelBox(
      g,
      [daX + k * 30, daY, 24, 34],
      isRej ? P.coral : P.green,
      isRej ? P.orange : P.blue,
      a3,
      {
        dir: 'y',
        fillA: 0.88,
        line: P.white,
        st: 1.05,
        main: true,
      },
    );
  }
  surround(g, [daX + 3 * 30 - 4, daY - 4, 32, 42], P.gold, a3, 1.5, false);
  ink(g, 'Draft Anchors', cx + 58, 478, 23, a3, P.gold, 'left', 'anchor', 700);

  // Artifact 4 (y = 645): Cached Vision Embeddings (4 image patches folding into compact vector!)
  const a4 = env * mix(0.24, 1, art4On);
  track(645, P.green, a4, 0.75);
  const veX = cx - 118;
  const veY = 621;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      jewelBox(g, [veX + c * 26, veY + r * 26, 22, 22], P.lightCyan, P.blue, a4, {
        dir: 'y',
        fillA: 0.86,
        line: P.white,
        st: 1.0,
        main: true,
      });
    }
  }
  g.line([veX + 56, 645, veX + 86, 645], P.white, 1.6, a4, true);
  jewelBox(g, [veX + 94, 631, 48, 28], P.green, P.blue, a4, {
    dir: 'x',
    fillA: 0.88,
    line: P.white,
    st: 1.1,
    main: true,
  });
  ink(g, 'Vision Embeds', cx + 58, 618, 23, a4, P.green, 'left', 'anchor', 700);

  // ── Lower Sweeping Bidirectional Return Arc (Trainer -> Rollout) + Hero Dot #2! ──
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
    if (returnOn > 0.45) {
      const retPts: XY[] = Array.from({length: 33}, (_, i) => bez(retP0, retC1, retC2, retP1, i / 32));
      heroDot(g, retPts, cycle(f, 110, 0.25), P.gold, env * returnOn, 5.4, 6);
    }
    ink(g, 'Co-Optimization  /  Fault Tolerance  /  AFlow', 960, 816, 23, env * returnOn, P.gold, 'center', 'anchor', 700);
  }
};
