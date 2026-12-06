// Act 7 · Scenes s05–s07 (§3.3.5 Fast MegaEngine & Fig 13 Dedicated Rank 0 Indexer).
// Pure 3Blue1Brown matte schematics on #000000 black. Zero neon, zero glass cards.
import {
  P,
  arc,
  at,
  bezPts,
  braceH,
  clamp,
  col,
  cross,
  cycle,
  dimTo,
  ink,
  matte,
  mix,
  mono,
  off,
  on,
  ramp,
  seg,
  stream,
  surround,
  tex,
  trace,
  type Scene,
  type XY,
} from './kit';

// ── s05: Fast MegaEngine — 136 Persistent Kernels & Producer–Consumer CU ───
export const persistentChain: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pBatch = on(b, 'batch', 30);
  const pPair = on(b, 'pair', 34);
  const pAttn = on(b, 'attn', 28);
  const pMoe = on(b, 'moe', 28);
  const pGroup = on(b, 'group', 36);
  const pCons = on(b, 'consumer', 34);
  const pProd = on(b, 'producer', 34);
  const pW = on(b, 'weights', 28);
  const pKv = on(b, 'kv', 28);
  const pRing = on(b, 'ring', 34);
  const pLayers = on(b, 'layers', 32);
  const pKernels = on(b, 'kernels', 42);
  const pIdx = on(b, 'index', 30);
  const pEarly = on(b, 'early', 38);
  const pRelay = on(b, 'relay', 36);
  const pGraphs = on(b, 'graphs', 32);
  const pSync = on(b, 'sync', 30);

  // Top centered identity floating cleanly on pure black
  const preA = intro * off(b, 'kernels', 28);
  tex(g, `\\text{Fast MegaEngine} \\quad (B = 1,\\; \\text{8-Way TP})`, 960, 84, 34, {
    a: clamp(0.45 * intro + 0.55 * pBatch) * off(b, 'kernels', 28),
    color: P.white,
  });
  ink(g, '交互式小批解码持久巨核链', 960, 128, 22, preA * 0.85, P.gloss, 'center', 'gloss');

  const chainEq = `68\\;\\text{Layers} \\;\\longrightarrow\\; ${col(P.cyan, '136')}\\;\\text{Persistent Kernels}\\;(${col(P.gold, '137')}\\;\\text{on Rank 0})`;
  tex(g, chainEq, 960, 88, 34, {a: pKernels, write: pKernels, color: P.white});
  ink(
    g,
    '每层 2 枚持久巨核，早启动依赖链零主机同步',
    960,
    134,
    22,
    pKernels * 0.85,
    P.gloss,
    'center',
    'gloss',
  );

  // ── Upper Apparatus: 68-Layer 136-Kernel Persistent Chain (x: 165..1755, y: 195..395) ──
  const chainY = 202;
  const tileH = 68;
  const tileW = 104;
  const gap = 8;

  // Left 3 layers (L1..L3 = 6 tiles), ellipsis, right 2 layers (L67..L68 = 4 tiles)
  const leftStart = 170;
  const rightStart = 1300;
  const tiles: Array<{x: number; layer: string; kind: 'attn' | 'moe'; idx: number}> = [
    {x: leftStart + 0 * (tileW + gap), layer: 'L1', kind: 'attn', idx: 0},
    {x: leftStart + 1 * (tileW + gap), layer: 'L1', kind: 'moe', idx: 1},
    {x: leftStart + 2 * (tileW + gap), layer: 'L2', kind: 'attn', idx: 2},
    {x: leftStart + 3 * (tileW + gap), layer: 'L2', kind: 'moe', idx: 3},
    {x: leftStart + 4 * (tileW + gap), layer: 'L3', kind: 'attn', idx: 4},
    {x: leftStart + 5 * (tileW + gap), layer: 'L3', kind: 'moe', idx: 5},
    {x: rightStart + 0 * (tileW + gap), layer: 'L67', kind: 'attn', idx: 6},
    {x: rightStart + 1 * (tileW + gap), layer: 'L67', kind: 'moe', idx: 7},
    {x: rightStart + 2 * (tileW + gap), layer: 'L68', kind: 'attn', idx: 8},
    {x: rightStart + 3 * (tileW + gap), layer: 'L68', kind: 'moe', idx: 9},
  ];

  // Spotlight tile index 2 (L2 Attn) when zooming into CU workgroup, then open full chain on pLayers
  const zoomMode = clamp(pGroup * (1 - pLayers * 0.85));

  for (const t of tiles) {
    const appear = clamp(0.28 * intro + 0.72 * pPair);
    const isZoomTile = t.idx === 2;
    const dim = dimTo(isZoomTile ? 1 : 1 - zoomMode * 0.72, 0.28);
    const c = t.kind === 'attn' ? P.cyan : P.orange;
    const kindBoost = t.kind === 'attn' ? mix(0.7, 1, pAttn) : mix(0.7, 1, pMoe);
    matte(g, [t.x, chainY, tileW, tileH], c, appear * dim * kindBoost, {fillAlpha: 0.84, st: 1.25});
    ink(g, t.kind === 'attn' ? 'Attn' : 'MoE', t.x + tileW * 0.5, chainY + 24, 21, appear * dim, P.white);
    mono(g, t.layer, t.x + tileW * 0.5, chainY + 51, 20, appear * dim * 0.85, P.white);
  }
  // Ellipsis between L3 and L67
  for (let d = 0; d < 3; d++) {
    g.dot(1058 + d * 42, chainY + tileH * 0.5, 4.2, P.gloss, clamp(0.25 * intro + 0.75 * pLayers) * (1 - zoomMode * 0.65));
  }
  ink(g, '136 Kernels (Rank 0: 137)', 1058, chainY + tileH + 22, 20, pIdx * 0.92, P.gold);

  // SurroundingRectangle on zoom tile L2 Attn while inspecting CU internals
  surround(g, [tiles[2].x - 4, chainY - 4, tileW + 8, tileH + 8], P.gold, zoomMode * 0.95, 1.6);

  // Early Dependent Kernel Launch staggered CU relay directly underneath chain (y: 300..395)
  if (pEarly > 0.01) {
    const relayY = 304;
    const laneH = 14;
    const laneGap = 7;
    const cuOffsets = [0, 32, 64, 18];
    const xA0 = tiles[0].x;
    const xA1 = tiles[0].x + tileW;
    const xM1 = tiles[1].x + tileW;
    for (let cu = 0; cu < 4; cu++) {
      const ly = relayY + cu * (laneH + laneGap);
      const splitX = mix(xA1 - 22, xA1 + cuOffsets[cu] * 0.52, pRelay);
      matte(g, [xA0, ly, splitX - xA0 - 3, laneH], P.cyan, pEarly * 0.88, {fillAlpha: 0.82, st: 0.9, main: false});
      matte(g, [splitX + 3, ly, xM1 + 26 - splitX, laneH], P.orange, pEarly * 0.88, {fillAlpha: 0.82, st: 0.9, main: false});
      g.dot(splitX, ly + laneH * 0.5, 3.2, P.gold, pRelay);
    }
    ink(g, 'Early Dependent Launch', 510, 328, 22, pEarly * 0.96, P.gold, 'left');
    ink(g, '先完工计算单元直接交接下一核', 510, 358, 20, pEarly * 0.84, P.gloss, 'left', 'gloss');
  }

  // 2 Captured Graphs / 0 Host Sync brace along bottom of upper chain
  if (pGraphs > 0.01) {
    braceH(g, leftStart, rightStart + 4 * tileW + 3 * gap, 396, 1, P.lightCyan, pGraphs * 0.9, 12);
    ink(
      g,
      '2 Captured Graphs — 0 Host Sync (2 个捕获执行图零主机同步)',
      960,
      432,
      22,
      clamp(pGraphs * 0.5 + pSync * 0.5),
      P.lightCyan,
    );
  }

  // ── Lower Apparatus: 1 Workgroup per Compute Unit (Producer -> Barrier Ring -> Consumer) ──
  const wgA = clamp(0.16 * intro + 0.84 * pGroup);
  const wgTop = 505;
  const wgMid = 640;
  const wgBot = 775;

  // Crisp subtle zoomRibbon connecting L2 Attn tile down to the Workgroup schematic (zero glow)
  g.zoomRibbon(
    [tiles[2].x, tiles[2].x + tileW, chainY + tileH + 4],
    [250, 1670, wgTop],
    P.cyan,
    {line: P.axis, st: 1.2, a: wgA * 0.55, fillAlpha: 0.08, main: false},
  );

  // Subtle top bracket line defining the 1 Workgroup / CU stage (NO filled dashboard box!)
  g.line([250, wgTop, 1670, wgTop], P.axis, 1.3, wgA * 0.55, false, true);
  ink(g, '1 Persistent Workgroup / Compute Unit', 960, wgTop - 18, 21, wgA * 0.9, P.white);

  // Left: Producer Warps (x: 270..680)
  const prodA = wgA * dimTo(clamp(0.35 + pProd * 0.65), 0.3);
  matte(g, [275, wgMid - 54, 195, 108], P.gold, prodA, {fillAlpha: 0.82, st: 1.3});
  ink(g, 'Producer Warps', 372, wgMid - 12, 22, prodA, P.bg, 'center', 'anchor', 700);
  ink(g, '生产者线程组', 372, wgMid + 20, 20, prodA, P.bg, 'center', 'gloss', 700);

  // Two clean streaming paths from Producer into Barrier Ring (Weights & KV Rows)
  const pWeightPath = seg([478, wgMid - 28], [866, wgMid - 28]);
  const pKvPath = seg([478, wgMid + 28], [866, wgMid + 28]);
  g.line([478, wgMid - 28, 862, wgMid - 28], P.gold, 2.0, prodA * clamp(0.3 + 0.7 * pW), true);
  g.line([478, wgMid + 28, 862, wgMid + 28], P.lightCyan, 2.0, prodA * clamp(0.3 + 0.7 * pKv), true);
  ink(g, 'Weights 权重页', 670, wgMid - 48, 20, prodA * pW, P.gold);
  ink(g, 'KV 异步块拷贝', 670, wgMid + 54, 20, prodA * pKv, P.lightCyan);
  stream(g, f, at(b, 'weights'), pWeightPath, 66, 2, P.gold, prodA * pW, 5);
  stream(g, f, at(b, 'kv'), pKvPath, 72, 2, P.lightCyan, prodA * pKv, 5);

  // Center: Barrier Ring (cx = 960, cy = wgMid, r = 78)
  const ringA = wgA * clamp(0.35 + 0.65 * pRing);
  const slots = 8;
  const ringR = 76;
  const activeSlot = cycle(f, 96) * slots;
  g.path(arc(960, wgMid, ringR, 0, Math.PI * 2, 64), P.axis, 2.0, ringA * 0.65, true);
  for (let s = 0; s < slots; s++) {
    const a0 = -Math.PI / 2 + (s / slots) * Math.PI * 2 + 0.08;
    const a1 = -Math.PI / 2 + ((s + 1) / slots) * Math.PI * 2 - 0.08;
    const dist = Math.min(Math.abs(s - activeSlot), slots - Math.abs(s - activeSlot));
    const lit = clamp(1 - dist / 1.4);
    // Smooth dual-layer segment highlight (zero ternary!)
    g.path(arc(960, wgMid, ringR, a0, a1, 14), P.blue, 8, ringA * 0.45 * (1 - lit));
    g.path(arc(960, wgMid, ringR, a0, a1, 14), P.gold, 9, ringA * lit);
  }
  ink(g, 'Barrier Ring', 960, wgMid - 10, 21, ringA, P.white);
  ink(g, '栅栏环缓冲', 960, wgMid + 18, 20, ringA * 0.88, P.gloss, 'center', 'gloss');

  // Right: Consumer Warps + MMA Tensor Tiles (x: 1240..1655)
  const consA = wgA * dimTo(clamp(0.35 + pCons * 0.65), 0.3);
  const cPath = seg([1048, wgMid], [1238, wgMid]);
  g.line([1048, wgMid, 1236, wgMid], P.cyan, 2.2, consA, true);
  stream(g, f, at(b, 'consumer'), cPath, 62, 2, P.cyan, consA, 5);

  matte(g, [1248, wgMid - 54, 196, 108], P.cyan, consA, {fillAlpha: 0.84, st: 1.3});
  ink(g, 'Consumer Warps', 1346, wgMid - 12, 22, consA, P.bg, 'center', 'anchor', 700);
  ink(g, '消费者线程组', 1346, wgMid + 20, 20, consA, P.bg, 'center', 'gloss', 700);

  // 2x2 MMA matte tensor output tiles on far right
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      matte(g, [1476 + c * 82, wgMid - 50 + r * 54, 72, 46], P.green, consA * 0.9, {fillAlpha: 0.8, st: 1.2});
      ink(g, 'MMA', 1476 + c * 82 + 36, wgMid - 50 + r * 54 + 23, 20, consA, P.white);
    }
  }
  g.line([250, wgBot, 1670, wgBot], P.axis, 1.0, wgA * 0.25, false, true);
};

// ── s06: In-Kernel 16-Byte Epoch-Tagged Atomic All-Reduce ──────────────────
export const allReduce: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pAr = on(b, 'ar', 36);
  const pScat = on(b, 'scatter', 30);
  const pGath = on(b, 'gather', 30);
  const pBar = on(b, 'barrier', 30);
  const pColl = on(b, 'collective', 30);
  const pSend = on(b, 'sender', 30);
  const pRec = on(b, 'record', 42);
  const pEpoch = on(b, 'epoch', 34);
  const pPush = on(b, 'push', 36);
  const pArena = on(b, 'arena', 34);
  const pRecv = on(b, 'receive', 34);
  const pPoll = on(b, 'poll', 34);
  const pAtom = on(b, 'atomic', 38);
  const pNorm = on(b, 'norm', 36);

  // Top centered mathematical decomposition floating cleanly on pure black
  tex(
    g,
    `\\text{All-Reduce} = ${col(P.cyan, '\\text{Reduce-Scatter}')} + ${col(P.green, '\\text{All-Gather}')}`,
    960,
    86,
    36,
    {a: clamp(0.35 * intro + 0.65 * pAr), write: 1},
  );
  ink(g, '核内融合通信，零全局栅栏与外部集合通信库', 960, 134, 22, clamp(pScat * 0.5 + pGath * 0.5) * 0.88, P.gloss, 'center', 'gloss');

  // ── Upper Hero Apparatus: 16-Byte Epoch-Tagged Record Anatomy (y: 200..395) ──
  const rx0 = 320;
  const cellW = 80;
  const cellH = 68;
  const ry = 232;
  const recA = clamp(0.28 * intro + 0.72 * pRec);

  ink(g, '16-Byte Epoch-Tagged Record', 960, 198, 23, recA, P.white);
  for (let i = 0; i < 16; i++) {
    const isTag = i >= 12;
    const cx = rx0 + i * cellW;
    const fill = isTag ? P.gold : P.cyan;
    const cellA = isTag ? recA * clamp(0.4 + 0.6 * pEpoch) : recA;
    matte(g, [cx, ry, cellW - 2, cellH], fill, cellA, {fillAlpha: isTag ? 0.88 : 0.8, st: 1.2});
    if (i === 0 || i === 3 || i === 7 || i === 11 || i === 12 || i === 15) {
      mono(g, String(i), cx + cellW * 0.5 - 1, ry + cellH * 0.5 + 1, 20, cellA, isTag ? P.bg : P.white);
    }
  }
  // Sub-braces for 12B Payload vs 4B Epoch Tag
  braceH(g, rx0, rx0 + 12 * cellW - 2, ry + cellH + 10, 1, P.cyan, recA * 0.9, 11);
  ink(g, '12B Slice Data (切片数据)', rx0 + 6 * cellW, ry + cellH + 40, 21, recA * 0.95, P.cyan);
  braceH(g, rx0 + 12 * cellW, rx0 + 16 * cellW - 2, ry + cellH + 10, 1, P.gold, recA * clamp(0.35 + 0.65 * pEpoch), 11);
  ink(g, '4B Epoch Tag (纪元标签)', rx0 + 14 * cellW, ry + cellH + 40, 21, recA * clamp(0.35 + 0.65 * pEpoch), P.gold);

  // Single-Copy-Atomic 128-bit SurroundingRectangle snapping around all 16 bytes!
  if (pAtom > 0.01) {
    surround(g, [rx0 - 8, ry - 8, 16 * cellW + 14, cellH + 16], P.gold, pAtom, 1.8);
    ink(
      g,
      'Single-Copy-Atomic Load (单拷贝原子读数与标签)',
      960,
      388,
      22,
      pAtom,
      P.gold,
    );
  }

  // ── Lower Hero Apparatus: Sender -> Peer-Mapped Arena -> Receiver -> Next Norm ──
  const flowY = 625;
  const flowA = clamp(0.3 * intro + 0.7 * pSend);

  // Crossed-out legacy barriers floating cleanly above the link (y = 468..515)
  if (pBar > 0.01) {
    const bx = 595;
    const by = 486;
    ink(g, 'Grid Barrier', bx, by, 22, pBar * 0.55, P.gloss);
    g.line([bx - 72, by + 6, bx + 72, by - 6], P.coral, 2.4, pBar * 0.95);
    if (pColl > 0.01) {
      const cx = 810;
      ink(g, 'NCCL Collective Lib', cx, by, 22, pColl * 0.55, P.gloss);
      g.line([cx - 108, by + 6, cx + 108, by - 6], P.coral, 2.4, pColl * 0.95);
    }
  }

  // Left: Sender GPU Rank i (4 slice tiles)
  ink(g, 'Sender GPU', 265, 514, 24, flowA, P.white);
  ink(g, '发送端切片', 265, 544, 20, flowA * 0.8, P.gloss, 'center', 'gloss');
  for (let s = 0; s < 4; s++) {
    const sy = 572 + s * 46;
    matte(g, [185, sy, 160, 36], P.cyan, flowA * dimTo(s === 1 ? 1 : 0.45, 0.35), {fillAlpha: 0.82, st: 1.2});
    mono(g, `Slice ${s}`, 265, sy + 18, 20, flowA, P.white);
  }

  // Direct peer-mapped push arrows from Sender -> Peer-Mapped Arena
  const pushA = clamp(0.25 * flowA + 0.75 * pPush);
  const pTop = bezPts([355, 590], [500, 590], [545, 578], [722, 578], 28);
  const pMid = bezPts([355, 636], [500, 636], [545, 634], [722, 634], 28);
  const pBot = bezPts([355, 728], [500, 728], [545, 718], [722, 718], 28);
  g.path(trace(pTop, pushA), P.axis, 1.5, pushA * 0.55);
  g.path(trace(pMid, pushA), P.gold, 2.6, pushA * 0.95, true);
  g.path(trace(pBot, pushA), P.axis, 1.5, pushA * 0.55);
  ink(g, 'Direct 16B Push', 538, 608, 21, pPush, P.gold);
  stream(g, f, at(b, 'push'), pMid, 62, 2, P.gold, pPush, 5.5);

  // Center: Peer-Mapped GPU Arena (8 destination rank slots, spotlight dimming on slot 3!)
  const arenaA = clamp(0.25 * flowA + 0.75 * pArena);
  ink(g, 'Peer-Mapped GPU Arena', 945, 514, 24, arenaA, P.white);
  ink(g, '全网映射对等内存区', 945, 544, 20, arenaA * 0.82, P.gloss, 'center', 'gloss');

  const arenaX = 735;
  const arenaY = 568;
  const slotW = 100;
  const slotH = 74;
  for (let i = 0; i < 8; i++) {
    const colIdx = i % 4;
    const rowIdx = Math.floor(i / 4);
    const sx = arenaX + colIdx * (slotW + 8);
    const sy = arenaY + rowIdx * (slotH + 10);
    const isTarget = i === 2;
    const slotDim = dimTo(isTarget ? 1 : 1 - pPoll * 0.76, 0.24);
    matte(g, [sx, sy, slotW, slotH], isTarget ? P.cyan : P.blue, arenaA * slotDim, {fillAlpha: isTarget ? 0.85 : 0.55, st: 1.2});
    // Mini gold epoch tag stripe at right edge of each slot
    matte(g, [sx + slotW - 22, sy, 22, slotH], P.gold, arenaA * slotDim, {fillAlpha: 0.9, st: 1.0, main: false});
    mono(g, `R${i}`, sx + 36, sy + slotH * 0.5, 21, arenaA * slotDim, P.white);
    if (isTarget && pPoll > 0.02) {
      surround(g, [sx - 4, sy - 4, slotW + 8, slotH + 8], P.gold, pPoll, 1.8);
    }
  }
  ink(g, '仅轮询目标纪元标签', 945, 766, 20, pPoll * 0.94, P.gold);

  // Right: Receiver Workgroup -> Atomic Load -> Next Layer Norm
  const recvA = clamp(0.25 * flowA + 0.75 * pRecv);
  const toRecv = seg([1172, flowY], [1325, flowY]);
  g.line([1172, flowY, 1322, flowY], P.gold, 2.4, recvA, true);
  stream(g, f, at(b, 'atomic'), toRecv, 58, 2, P.gold, pAtom, 5);
  ink(g, 'Atomic Load', 1248, flowY - 22, 20, pAtom, P.gold);

  matte(g, [1335, flowY - 52, 175, 104], P.cyan, recvA, {fillAlpha: 0.82, st: 1.25});
  ink(g, 'Receiver WG', 1422, flowY - 12, 22, recvA, P.bg, 'center', 'anchor', 700);
  ink(g, '接收工作组', 1422, flowY + 18, 20, recvA, P.bg, 'center', 'gloss', 700);

  if (pNorm > 0.01) {
    g.line([1518, flowY, 1582, flowY], P.green, 2.4, pNorm, true);
    matte(g, [1590, flowY - 52, 165, 104], P.green, pNorm, {fillAlpha: 0.85, st: 1.25});
    ink(g, 'RMSNorm', 1672, flowY - 12, 22, pNorm, P.bg, 'center', 'anchor', 700);
    ink(g, '就地拼回输入', 1672, flowY + 18, 20, pNorm, P.bg, 'center', 'gloss', 700);
  }
};

// ── s07: Fig 13 — Dedicated Rank 0 1-Layer-Ahead Indexer Timeline ──────────
export const dedicatedIndexer: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pIndex = on(b, 'index', 34);
  const pMain = on(b, 'main', 34);
  const pHeads = on(b, 'heads', 28);
  const pLayers = on(b, 'layers', 30);
  const pInside = on(b, 'inside', 34);
  const pRes = on(b, 'residual', 32);
  const pRing = on(b, 'ring', 32);
  const pScores = on(b, 'scores', 34);
  const pTop = on(b, 'top', 34);
  const pIdle = on(b, 'idle', 30);
  const pPush = on(b, 'push', 42);
  const pProd = on(b, 'producer', 34);
  const pPref = on(b, 'prefetch', 38);
  const pTok = on(b, 'tokens', 34);
  const pCons = on(b, 'consumer', 34);
  const pNorm = on(b, 'norm', 32);

  // Top centered identity floating cleanly on pure black + quiet unboxed Fig 13 citation
  const topEq = `B = 1:\\quad ${col(P.gold, '\\text{Rank 0 Indexer}')}\\;(\\text{1-Layer Ahead}) \\;\\longrightarrow\\; ${col(P.cyan, '2{,}048\\;\\text{Prefetched Tokens}')}`;
  tex(g, topEq, 940, 86, 33, {a: clamp(0.45 * intro + 0.55 * pIndex), color: P.white});
  ink(g, 'Fig 13', 1765, 86, 18, intro * 0.44, P.gloss, 'right', 'source');

  // Column coordinates for Layer n-1, Layer n, Layer n+1
  const c0x = 400;
  const c1x = 805;
  const c2x = 1275;
  const c3x = 1765;

  // Quiet vertical layer boundaries + LaTeX layer headers
  g.line([c0x, 165, c0x, 775], P.axis, 1.2, intro * 0.45, false, true, true);
  g.line([c1x, 165, c1x, 775], P.axis, 1.4, intro * 0.55, false, false, true);
  g.line([c2x, 165, c2x, 775], P.axis, 1.4, intro * 0.55, false, false, true);
  tex(g, '\\text{Layer } n-1', (c0x + c1x) * 0.5, 178, 24, {a: intro * 0.72, color: P.gloss});
  tex(g, '\\text{Layer } n', (c1x + c2x) * 0.5, 178, 26, {a: intro * dimTo(clamp(0.4 + pInside * 0.6), 0.55), color: P.white});
  tex(g, '\\text{Layer } n+1', (c2x + c3x) * 0.5, 178, 26, {a: intro * dimTo(clamp(0.4 + pProd * 0.6), 0.55), color: P.white});

  // ── Upper Row: Rank 0 Dedicated Indexer (y: 235..395) ───────────────────
  const yR0 = 250;
  const hR0 = 132;
  const r0A = clamp(0.35 * intro + 0.65 * pIndex);

  ink(g, 'Rank 0', 375, yR0 + 26, 26, r0A, P.gold, 'right', 'anchor', 700);
  ink(g, 'Dedicated Indexer', 375, yR0 + 60, 21, r0A, P.white, 'right');
  ink(g, '68 层索引 + 压缩缓存', 375, yR0 + 94, 20, r0A * clamp(0.35 + 0.65 * pLayers), P.gloss, 'right', 'gloss');

  // Layer n-1 on Rank 0 (quiet context)
  matte(g, [c0x + 18, yR0 + 18, 175, 96], P.gold, r0A * 0.28, {fillAlpha: 0.65, st: 1.1, main: false});
  tex(g, '\\text{Idx } n', c0x + 105, yR0 + 66, 22, {a: r0A * 0.45, color: P.white});
  matte(g, [c0x + 205, yR0 + 18, 175, 96], P.purple, r0A * 0.28, {fillAlpha: 0.65, st: 1.1, main: false});
  ink(g, 'Top-128', c0x + 292, yR0 + 66, 21, r0A * 0.45, P.white);

  // Layer n on Rank 0 (HERO: 3-Slot Ring x'_{n-1} -> Idx n+1 -> Idle MoE Top-128)
  const r0Hero = r0A * dimTo(clamp(1 - pProd * 0.35), 0.55);

  // Compact 3-slot residual ring feeding x'_{n-1}
  const ringCx = c1x + 56;
  const ringCy = yR0 + 66;
  if (pRing > 0.01) {
    g.path(arc(ringCx, ringCy, 32, 0, Math.PI * 2, 40), P.axis, 1.5, r0Hero * pRing * 0.7);
    for (let s = 0; s < 3; s++) {
      const a0 = -Math.PI / 2 + (s * 2 * Math.PI) / 3 + 0.14;
      const a1 = -Math.PI / 2 + ((s + 1) * 2 * Math.PI) / 3 - 0.14;
      g.path(arc(ringCx, ringCy, 32, a0, a1, 16), s === 0 ? P.gold : P.blue, 5, r0Hero * pRing);
    }
    tex(g, "x'_{n-1}", ringCx, ringCy + 2, 20, {a: r0Hero * pRes, color: P.white});
    ink(g, '3-Slot Ring', ringCx, ringCy + 52, 18, r0Hero * pRing * 0.85, P.gloss, 'center', 'source');
  }

  // Idx n+1 matte gold tile
  const idxX = c1x + 112;
  matte(g, [idxX, yR0 + 14, 158, 104], P.gold, r0Hero * clamp(0.35 + 0.65 * pScores), {fillAlpha: 0.88, st: 1.3});
  tex(g, '\\text{Idx } n+1', idxX + 79, yR0 + 52, 24, {a: r0Hero * clamp(0.35 + 0.65 * pScores), color: P.bg});
  ink(g, '抢先索引打分', idxX + 79, yR0 + 88, 20, r0Hero * pScores, P.bg, 'center', 'gloss', 700);

  // Idle MoE WGs -> Exact Top-128 tile
  const topX = idxX + 170;
  matte(g, [topX, yR0 + 14, 174, 104], P.purple, r0Hero * clamp(0.25 + 0.75 * pTop), {fillAlpha: 0.86, st: 1.3});
  ink(g, 'Exact Top-128', topX + 87, yR0 + 48, 22, r0Hero * pTop, P.white, 'center', 'anchor', 700);
  ink(g, 'Idle MoE WGs', topX + 87, yR0 + 80, 20, r0Hero * pIdle * 0.92, P.white);
  ink(g, '空闲工作组选块', topX + 87, yR0 + 106, 18, r0Hero * pIdle * 0.85, P.gold, 'center', 'source');

  // Layer n+1 on Rank 0 (quiet next-step preview)
  matte(g, [c2x + 18, yR0 + 18, 180, 96], P.gold, r0A * 0.24, {fillAlpha: 0.55, st: 1.0, main: false});
  tex(g, '\\text{Idx } n+2', c2x + 108, yR0 + 66, 22, {a: r0A * 0.4, color: P.white});

  // ── Diagonal Cross-Rank Push Arrow (Layer n Top-128 -> Layer n+1 Main Arena) ──
  const pushPts = bezPts([topX + 95, yR0 + 124], [topX + 110, 470], [c2x - 10, 455], [c2x + 26, 540], 34);
  if (pPush > 0.01) {
    g.path(trace(pushPts, pPush), P.gold, 3.2, pPush, true);
    // Arrowhead at destination
    g.line([c2x + 16, 526, c2x + 26, 542], P.gold, 3.2, pPush);
    g.line([c2x + 38, 528, c2x + 26, 542], P.gold, 3.2, pPush);
    stream(g, f, at(b, 'push'), pushPts, 64, 2, P.gold, pPush, 5.5);
    ink(g, '128 Block IDs', 1170, 444, 21, pPush, P.gold, 'right', 'anchor', 700);
    ink(g, '超前 1 层直推块号', 1170, 472, 20, pPush * 0.9, P.gold, 'right', 'gloss');
  }

  // ── Lower Row: Ranks 1–7 Main Branch (y: 540..750) ──────────────────────
  const yM = 544;
  const mA = clamp(0.35 * intro + 0.65 * pMain);

  ink(g, 'Ranks 1–7', 375, yM + 34, 26, mA, P.cyan, 'right', 'anchor', 700);
  ink(g, 'Main Branch', 375, yM + 70, 21, mA, P.white, 'right');
  ink(g, '128 Q Heads (主分支)', 375, yM + 104, 20, mA * clamp(0.35 + 0.65 * pHeads), P.gloss, 'right', 'gloss');

  // Layer n-1 & Layer n on Ranks 1-7 (context dimming when Layer n+1 overlap activates)
  const mainCtxDim = dimTo(1 - pProd * 0.65, 0.28);
  for (const [lx, lw] of [
    [c0x + 18, 175],
    [c1x + 18, 210],
  ] as const) {
    matte(g, [lx, yM + 20, lw, 118], P.cyan, mA * mainCtxDim, {fillAlpha: 0.78, st: 1.2});
    ink(g, 'Attn', lx + lw * 0.5, yM + 79, 22, mA * mainCtxDim, P.white);
    matte(g, [lx + lw + 12, yM + 20, lw, 118], P.green, mA * mainCtxDim, {fillAlpha: 0.78, st: 1.2});
    ink(g, 'MoE', lx + lw + 12 + lw * 0.5, yM + 79, 22, mA * mainCtxDim, P.white);
  }

  // Layer n+1 on Ranks 1–7: Parallel Producer Prefetch + Consumer Norm/Proj Overlap!
  const n1X = c2x + 18;
  const n1W = c3x - n1X - 10;
  const prodLaneA = mA * clamp(0.28 + 0.72 * pProd);
  const consLaneA = mA * clamp(0.28 + 0.72 * pCons);

  // Producer sub-lane (top half): Block IDs ready at t=0 -> Prefetch 2,048 Tokens
  const prefW = mix(110, n1W * 0.72, pPref);
  matte(g, [n1X, yM + 6, prefW, 74], P.gold, prodLaneA, {fillAlpha: 0.86, st: 1.3});
  ink(g, 'Prefetch 2,048 Tokens', n1X + prefW * 0.5, yM + 32, 20, prodLaneA * pTok, P.bg, 'center', 'anchor', 700);
  ink(g, '生产者预取召回词元', n1X + prefW * 0.5, yM + 58, 18, prodLaneA * pTok, P.bg, 'center', 'source', 700);

  // Consumer sub-lane (bottom half): Simultaneous RMSNorm + QKV Projection -> MSA2
  const normW = n1W * 0.72;
  matte(g, [n1X, yM + 92, normW, 74], P.cyan, consLaneA, {fillAlpha: 0.84, st: 1.3});
  ink(g, 'RMSNorm + QKV Proj', n1X + normW * 0.5, yM + 118, 20, consLaneA * pNorm, P.bg, 'center', 'anchor', 700);
  ink(g, '消费者归一化与投影', n1X + normW * 0.5, yM + 144, 18, consLaneA * pNorm, P.bg, 'center', 'source', 700);

  // Joined MSA2 Sparse Attention block right after prefetch finishes
  matte(g, [n1X + normW + 10, yM + 6, n1W - normW - 10, 160], P.green, clamp(pTok * 0.5 + pNorm * 0.5), {
    fillAlpha: 0.84,
    st: 1.3,
  });
  ink(g, 'MSA2', n1X + normW + 10 + (n1W - normW - 10) * 0.5, yM + 86, 22, clamp(pTok * 0.5 + pNorm * 0.5), P.white);

  // Bottom Manim brace spotlighting exact overlap
  if (pNorm > 0.02) {
    surround(g, [n1X - 5, yM, normW + 10, 172], P.gold, pNorm * 0.9, 1.6);
    braceH(g, n1X, n1X + normW, yM + 180, 1, P.gold, pNorm, 12);
    ink(g, 'Full Prefetch Overlap (零等待并行隐藏)', n1X + normW * 0.5, yM + 214, 20, pNorm, P.gold);
  }
};
