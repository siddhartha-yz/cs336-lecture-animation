// Act 7 · Scenes s05–s07 (§3.3.5 Fast MegaEngine & Fig 13 Dedicated Rank 0 Indexer).
// Refined 3B1B Cinema v3: 3D perspective persistent chain + luminous adjacent-hue gradients on #000000 black.
// Strictly glow = 0 on all rect & text; restrained focal glow (5..6) only on hero moving beads.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  GRAD,
  P,
  arc,
  at,
  bezPts,
  braceH,
  clamp,
  col,
  cycle,
  dimTo,
  ease,
  ink,
  lin,
  lume,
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

const proj = (cam: Cam3D, p: Vec3): XY => {
  const q = cam.project(p);
  return [q.x, q.y];
};

// ── s05: Fast MegaEngine — 3D Perspective 68-Layer Persistent Chain & CU Workgroup ──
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
  const pNext = on(b, 'next', 32);
  const pGraphs = on(b, 'graphs', 32);
  const pSync = on(b, 'sync', 30);

  // Centered minimalist top anchor floating cleanly on pure black (zero PPT title bar, zero top-right pill)
  const preA = intro * off(b, 'kernels', 28);
  tex(g, `\\text{Fast MegaEngine} \\quad (B = 1,\\; \\text{8-Way TP})`, 960, 72, 33, {
    a: clamp(0.45 * intro + 0.55 * pBatch) * off(b, 'kernels', 28),
    color: P.white,
  });
  ink(g, '交互式小批解码持久巨核链', 960, 114, 21, preA * 0.86, P.gloss, 'center', 'gloss');

  const chainEq = `68\\;\\text{Layers} \\;\\longrightarrow\\; ${col(P.cyan, '136')}\\;\\text{Persistent Kernels}\\;(${col(P.gold, '137')}\\;\\text{on Rank 0})`;
  tex(g, chainEq, 960, 72, 33, {a: pKernels, write: pKernels, color: P.white});
  ink(
    g,
    '每层 2 枚持久巨核，早启动依赖链零主机同步',
    960,
    114,
    21,
    pKernels * 0.86,
    P.gloss,
    'center',
    'gloss',
  );

  // ── Upper Showpiece: 3D Perspective 68-Layer Persistent Chain (y ≈ 180..505) ──
  const tCam = lin(f, 0, b.row.frames);
  const cam = makeCam3D({
    yaw: mix(-0.34, -0.22, tCam),
    pitch: mix(0.36, 0.31, tCam),
    dist: mix(7.4, 6.8, lin(f, at(b, 'layers'), Math.max(1, b.row.frames - at(b, 'layers')))),
    cx: 960,
    cy: 304,
    scale: 1230,
    target: [0.05, 0, 0.12],
  });

  // Subtle crisp blue perspective floor grid resting beneath the 68-layer lane
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.8],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.74,
    stepY: 0.525,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.19 * intro,
    borderAlpha: 0.48 * intro,
    st: 1.15,
  });

  // 12 receding 3D layer slabs representing Layers 1..68 (painter-ordered far -> near)
  const N = 12;
  const xStart = -3.25;
  const xEnd = 3.45;
  const slabSpan = (xEnd - xStart) / N;
  const attnFocus = mix(0.42, 1, pAttn);
  const moeFocus = mix(0.38, 1, pMoe);
  const layerSweep = ramp(f, at(b, 'layers'), 90);
  const zoomFocus = clamp(pGroup * (1 - pLayers * 0.85));

  // Projected 3D relay rail points for the focal moving pulse racing down the chain
  const relayPts: XY[] = [];
  for (let i = 0; i < N; i++) {
    const x0 = mix(xStart, xEnd, i / N);
    relayPts.push(proj(cam, [x0 + slabSpan * 0.22, -0.02, 0.27]));
    relayPts.push(proj(cam, [x0 + slabSpan * 0.68, 0.02, 0.27]));
  }

  for (let i = N - 1; i >= 0; i--) {
    const x0 = mix(xStart, xEnd, i / N);
    const depthFade = mix(1, 0.4, i / (N - 1));
    const reveal = i < 4 ? intro : clamp((intro * 0.45 + layerSweep * 1.2 - i * 0.05) / 0.4) * intro;
    if (reveal <= 0.01) continue;

    // Extruded 3D plate: front wall + luminous adjacent-hue gradient top face (strictly glow = 0)
    const plate = (xa: number, xb: number, fill: string, fill2: string, edge: string, alpha: number) => {
      const z = 0.18;
      const top = (
        [
          [xa, -0.78, z],
          [xb, -0.78, z],
          [xb, 0.78, z],
          [xa, 0.78, z],
        ] as const
      ).map((p) => proj(cam, p));
      const front = (
        [
          [xa, -0.78, 0],
          [xb, -0.78, 0],
          [xb, -0.78, z],
          [xa, -0.78, z],
        ] as const
      ).map((p) => proj(cam, p));
      g.poly(front, {fill: fill2, line: edge, st: 1.0, a: alpha * 0.62, fillAlpha: 0.62, main: i < 6});
      g.poly(top, {fill, fill2, line: edge, st: 1.3, a: alpha, fillAlpha: 0.82, main: i < 8});
    };

    const aW = slabSpan * 0.4;
    const gap = slabSpan * 0.06;
    const isHero = i === 0;
    const dimHero = dimTo(isHero ? 1 : 1 - zoomFocus * 0.45, 0.42);
    const attnA = reveal * depthFade * attnFocus * dimHero * (isHero ? 1 : 0.88);
    const moeA = reveal * depthFade * moeFocus * dimHero * (isHero ? 1 : 0.88);

    // Alternating teal/cyan (Attention-side) & crimson/orange (MoE-side) 3D slabs
    plate(x0, x0 + aW, P.lightCyan, P.blue, P.lightCyan, attnA);
    plate(x0 + aW + gap, x0 + 2 * aW + gap, P.orange, P.coral, P.gold, moeA);

    // Smooth 12-point parabolic golden hop arcs leaping between Attention -> MoE and MoE -> next Layer Attention
    if (pPair > 0.01) {
      const hopAlpha = reveal * depthFade * mix(0.38, 0.94, pEarly) * pPair * dimHero;
      const arch = (xa: number, xb: number, peakZ: number): Vec3[] =>
        Array.from({length: 13}, (_, k) => {
          const u = k / 12;
          return [mix(xa, xb, u), 0, 0.2 + (peakZ - 0.2) * 4 * u * (1 - u)] as Vec3;
        });
      drawCurve3D(g, cam, arch(x0 + aW * 0.82, x0 + aW + gap + aW * 0.18, 0.42), P.gold, {st: 2.2, a: hopAlpha});
      if (i < N - 1) {
        const nextX = mix(xStart, xEnd, (i + 1) / N);
        drawCurve3D(g, cam, arch(x0 + 2 * aW + gap * 0.92, nextX + aW * 0.18, 0.46), P.gold, {
          st: 1.9,
          a: hopAlpha * mix(0.32, 0.95, pEarly),
        });
      }
    }
  }

  // Dedicated Rank 0 +1 Indexer golden 3D plate on the far side rail (136 -> 137)
  if (pIdx > 0.01) {
    const ix0 = xEnd - 0.62;
    const ix1 = xEnd + 0.08;
    const idxFront = (
      [
        [ix0, 0.92, 0],
        [ix1, 0.92, 0],
        [ix1, 0.92, 0.24],
        [ix0, 0.92, 0.24],
      ] as const
    ).map((p) => proj(cam, p));
    const idxTop = (
      [
        [ix0, 0.92, 0.24],
        [ix1, 0.92, 0.24],
        [ix1, 1.38, 0.24],
        [ix0, 1.38, 0.24],
      ] as const
    ).map((p) => proj(cam, p));
    g.poly(idxFront, {fill: P.orange, line: P.gold, st: 1.0, a: pIdx * 0.72, fillAlpha: 0.72, main: false});
    g.poly(idxTop, {fill: P.gold, fill2: P.orange, line: P.white, st: 1.4, a: pIdx, fillAlpha: 0.88, main: true});
  }

  // Restrained focal moving pulse (glow = 6) racing along the 3D persistent chain!
  if (pEarly > 0.01) {
    stream(g, f, at(b, 'early'), relayPts, 96, 3, P.gold, pEarly, 6.2, 6);
  }
  if (pNext > 0.01) {
    stream(g, f, at(b, 'next'), relayPts, 76, 2, P.lightCyan, pNext, 5.2, 5);
  }

  // Clean unboxed 3D margin callouts with thin leaders (positioned cleanly in open black margins)
  const attnTop = proj(cam, [xStart + slabSpan * 0.2, 0.78, 0.2]);
  ink(g, 'Attention-Side', 240, 198, 22, pAttn, P.lightCyan, 'center');
  g.line([295, 214, attnTop[0], attnTop[1]], P.lightCyan, 1.3, 0.75 * pAttn);
  g.dot(attnTop[0], attnTop[1], 3.8, P.lightCyan, pAttn);

  const moeTop = proj(cam, [xStart + slabSpan * 0.68, 0.78, 0.2]);
  ink(g, 'MoE-Side', 640, 174, 22, pMoe, P.orange, 'center');
  g.line([640, 190, moeTop[0], moeTop[1]], P.orange, 1.3, 0.75 * pMoe);
  g.dot(moeTop[0], moeTop[1], 3.8, P.orange, pMoe);

  const farTop = proj(cam, [xEnd - 0.35, 0.78, 0.22]);
  ink(g, '68 Layers (136 Kernels)', 1768, 174, 21, pLayers, P.gold, 'right');
  g.line([1518, 184, farTop[0], farTop[1]], P.gold, 1.3, 0.72 * pLayers);
  g.dot(farTop[0], farTop[1], 3.8, P.gold, pLayers);

  // ── Zoom Ribbon from foreground Hero Layer 1 3D Slab into Lower Workgroup Stage ──
  const wgA = clamp(0.18 * intro + 0.82 * pGroup);
  const zRibbonT = ramp(f, at(b, 'group') - 10, 52);
  const heroL = proj(cam, [xStart, -0.78, 0.04]);
  const heroR = proj(cam, [xStart + slabSpan * 0.88, -0.78, 0.04]);
  const wgTop = 530;
  const wgMid = 668;
  const wgBot = 774;

  g.zoomRibbon([heroL[0], heroR[0], heroL[1] + 4], [150, 1005, wgTop], P.cyan, {
    fill2: P.blue,
    line: P.lightCyan,
    st: 1.2,
    a: 0.44 * wgA,
    fillAlpha: 0.08,
    t: zRibbonT,
    main: false,
  });

  // ── Lower Left (x: 135..1020): 1 Persistent Workgroup / Compute Unit (NO glass box!) ──
  g.line([135, wgTop, 1020, wgTop], P.axis, 1.25, wgA * 0.55, false, true);
  g.line([135, wgBot, 1020, wgBot], P.axis, 1.0, wgA * 0.25, false, true);
  ink(g, '1 Persistent Workgroup / Compute Unit', 578, wgTop + 26, 20, wgA * 0.92, P.white);

  // Producer Warps (luminous gold -> orange gradient, glow = 0)
  const prodA = wgA * dimTo(clamp(0.38 + pProd * 0.62), 0.34);
  lume(g, [132, wgMid - 48, 166, 96], ...(GRAD.gold.slice(0, 2) as [string, string]), prodA, {
    dir: 'x',
    line: P.gold,
    st: 1.2,
    fillAlpha: 0.88,
  });
  ink(g, 'Producer Warps', 215, wgMid - 12, 20, prodA, P.bg, 'center', 'anchor', 700);
  ink(g, '生产者线程组', 215, wgMid + 18, 20, prodA, P.bg, 'center', 'gloss', 700);

  // Weights & KV async copy lanes into Barrier Ring
  const pWeightPath = seg([304, wgMid - 24], [472, wgMid - 24]);
  const pKvPath = seg([304, wgMid + 24], [472, wgMid + 24]);
  g.line([304, wgMid - 24, 468, wgMid - 24], P.gold, 2.0, prodA * clamp(0.32 + 0.68 * pW), true);
  g.line([304, wgMid + 24, 468, wgMid + 24], P.lightCyan, 2.0, prodA * clamp(0.32 + 0.68 * pKv), true);
  ink(g, 'Weights 权重页', 386, wgMid - 48, 20, prodA * pW, P.gold);
  ink(g, 'KV 异步块拷贝', 386, wgMid + 52, 20, prodA * pKv, P.lightCyan);
  stream(g, f, at(b, 'weights'), pWeightPath, 66, 2, P.gold, prodA * pW, 4.6);
  stream(g, f, at(b, 'kv'), pKvPath, 72, 2, P.lightCyan, prodA * pKv, 4.6);

  // Center: Barrier Ring (cx = 550, cy = wgMid, r = 70, smooth dual-layer segments)
  const ringA = wgA * clamp(0.38 + 0.62 * pRing);
  const ringCx = 550;
  const ringR = 70;
  const slots = 8;
  const activeSlot = cycle(f, 96) * slots;
  g.path(arc(ringCx, wgMid, ringR, 0, Math.PI * 2, 56), P.axis, 1.8, ringA * 0.62, true);
  for (let s = 0; s < slots; s++) {
    const a0 = -Math.PI / 2 + (s / slots) * Math.PI * 2 + 0.09;
    const a1 = -Math.PI / 2 + ((s + 1) / slots) * Math.PI * 2 - 0.09;
    const dist = Math.min(Math.abs(s - activeSlot), slots - Math.abs(s - activeSlot));
    const lit = clamp(1 - dist / 1.4);
    g.path(arc(ringCx, wgMid, ringR, a0, a1, 12), P.blue, 7, ringA * 0.45 * (1 - lit));
    g.path(arc(ringCx, wgMid, ringR, a0, a1, 12), P.gold, 8, ringA * lit);
  }
  ink(g, 'Barrier Ring', ringCx, wgMid - 12, 20, ringA, P.white);
  ink(g, '栅栏环缓冲', ringCx, wgMid + 16, 20, ringA * 0.88, P.gloss, 'center', 'gloss');

  // Consumer Warps + 2x2 MMA luminous tiles
  const consA = wgA * dimTo(clamp(0.38 + pCons * 0.62), 0.34);
  const cPath = seg([ringCx + ringR + 8, wgMid], [706, wgMid]);
  g.line([ringCx + ringR + 8, wgMid, 704, wgMid], P.lightCyan, 2.2, consA, true);
  stream(g, f, at(b, 'consumer'), cPath, 62, 2, P.lightCyan, consA, 4.6);

  lume(g, [712, wgMid - 48, 172, 96], P.blue, P.lightCyan, consA, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.2,
    fillAlpha: 0.88,
  });
  ink(g, 'Consumer Warps', 798, wgMid - 12, 20, consA, P.bg, 'center', 'anchor', 700);
  ink(g, '消费者线程组', 798, wgMid + 18, 20, consA, P.bg, 'center', 'gloss', 700);

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      lume(g, [900 + c * 62, wgMid - 46 + r * 50, 56, 42], P.cyan, P.green, consA * 0.92, {
        dir: 'y',
        line: P.white,
        st: 1.0,
        fillAlpha: 0.86,
      });
      ink(g, 'MMA', 900 + c * 62 + 28, wgMid - 46 + r * 50 + 21, 20, consA, P.bg, 'center', 'anchor', 700);
    }
  }

  // ── Lower Right (x: 1090..1775): Early Dependent Launch Staggered CU Relay ──
  const relayStageA = clamp(0.16 * wgA + 0.84 * pEarly);
  g.line([1090, wgTop, 1775, wgTop], P.axis, 1.25, relayStageA * 0.55, false, true);
  g.line([1090, wgBot, 1775, wgBot], P.axis, 1.0, relayStageA * 0.25, false, true);
  ink(g, 'Early Dependent Launch', 1432, wgTop + 26, 21, relayStageA, P.gold);
  ink(g, '先完工计算单元直接交接下一核', 1432, wgTop + 56, 20, relayStageA * 0.86, P.gloss, 'center', 'gloss');

  const closeGap = ramp(f, at(b, 'early'), 72);
  const handoffWave = cycle(f - at(b, 'relay'), 112);
  const cuStart = 1170;
  const cuEnd = 1762;
  for (let cu = 0; cu < 4; cu++) {
    const ly = 612 + cu * 38;
    const seam = 1388 + cu * 36;
    const gapW = mix(72, 6, closeGap);
    mono(g, `CU${cu}`, 1128, ly + 11, 20, relayStageA * 0.88, P.gloss);
    lume(g, [cuStart, ly, seam - cuStart, 22], P.blue, P.lightCyan, relayStageA, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.0,
      fillAlpha: 0.88,
      main: cu === 0,
    });
    lume(g, [seam + gapW, ly, cuEnd - (seam + gapW), 22], P.coral, P.orange, relayStageA, {
      dir: 'x',
      line: P.gold,
      st: 1.0,
      fillAlpha: 0.88,
      main: cu === 0,
    });
    if (pRelay > 0.01) {
      const localU = clamp((handoffWave * 1.5 - cu * 0.16) / 0.55);
      const sx = mix(seam - 8, seam + gapW + 18, ease(localU));
      const sparkA = 4 * localU * (1 - localU) * pRelay;
      g.dot(sx, ly + 11, 5.5, P.gold, sparkA, false, 5);
      g.dot(sx, ly + 11, 2.2, P.white, sparkA);
    }
  }

  // Bottom 2 Captured Graphs / 0 Host Sync takeaway cleanly below both lower stages
  if (pGraphs > 0.01) {
    braceH(g, 135, 1775, 792, 1, P.lightCyan, pGraphs * 0.88, 11);
    ink(
      g,
      '2 Captured Graphs — 0 Host Sync (2 个捕获执行图零主机同步)',
      955,
      830,
      22,
      clamp(pGraphs * 0.5 + pSync * 0.5),
      P.lightCyan,
    );
  }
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
  ink(
    g,
    '核内融合通信，零全局栅栏与外部集合通信库',
    960,
    134,
    22,
    clamp(pScat * 0.5 + pGath * 0.5) * 0.88,
    P.gloss,
    'center',
    'gloss',
  );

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
    const cellA = isTag ? recA * clamp(0.4 + 0.6 * pEpoch) : recA;
    if (isTag) {
      lume(g, [cx, ry, cellW - 2, cellH], P.gold, P.orange, cellA, {
        dir: 'y',
        line: P.white,
        st: 1.15,
        fillAlpha: 0.9,
      });
    } else {
      lume(g, [cx, ry, cellW - 2, cellH], P.blue, P.lightCyan, cellA, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.1,
        fillAlpha: 0.86,
      });
    }
    if (i === 0 || i === 3 || i === 7 || i === 11 || i === 12 || i === 15) {
      mono(g, String(i), cx + cellW * 0.5 - 1, ry + cellH * 0.5 + 1, 20, cellA, isTag ? P.bg : P.white);
    }
  }
  // Sub-braces for 12B Payload vs 4B Epoch Tag
  braceH(g, rx0, rx0 + 12 * cellW - 2, ry + cellH + 10, 1, P.lightCyan, recA * 0.9, 11);
  ink(g, '12B Slice Data (切片数据)', rx0 + 6 * cellW, ry + cellH + 40, 21, recA * 0.95, P.lightCyan);
  braceH(g, rx0 + 12 * cellW, rx0 + 16 * cellW - 2, ry + cellH + 10, 1, P.gold, recA * clamp(0.35 + 0.65 * pEpoch), 11);
  ink(g, '4B Epoch Tag (纪元标签)', rx0 + 14 * cellW, ry + cellH + 40, 21, recA * clamp(0.35 + 0.65 * pEpoch), P.gold);

  // Single-Copy-Atomic 128-bit SurroundingRectangle snapping around all 16 bytes
  if (pAtom > 0.01) {
    surround(g, [rx0 - 8, ry - 8, 16 * cellW + 14, cellH + 16], P.gold, pAtom, 1.8);
    ink(g, 'Single-Copy-Atomic Load (单拷贝原子读数与标签)', 960, 388, 22, pAtom, P.gold);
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

  // Left: Sender GPU Rank i (4 luminous slice tiles)
  ink(g, 'Sender GPU', 265, 514, 24, flowA, P.white);
  ink(g, '发送端切片', 265, 544, 20, flowA * 0.8, P.gloss, 'center', 'gloss');
  for (let s = 0; s < 4; s++) {
    const sy = 572 + s * 46;
    lume(g, [185, sy, 160, 36], P.blue, P.lightCyan, flowA * dimTo(s === 1 ? 1 : 0.45, 0.35), {
      dir: 'x',
      line: P.lightCyan,
      st: 1.1,
      fillAlpha: 0.86,
    });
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
  // Restrained focal accent glow = 5 on hero 16B push bead
  stream(g, f, at(b, 'push'), pMid, 62, 2, P.gold, pPush, 5.5, 5);

  // Center: Peer-Mapped GPU Arena (8 destination rank slots, spotlight dimming on slot 2)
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
    lume(
      g,
      [sx, sy, slotW, slotH],
      P.blue,
      isTarget ? P.lightCyan : P.cyan,
      arenaA * slotDim,
      {dir: 'x', line: isTarget ? P.white : P.lightCyan, st: 1.15, fillAlpha: isTarget ? 0.88 : 0.62},
    );
    // Luminous gold -> orange epoch tag stripe at right edge of each slot
    lume(g, [sx + slotW - 22, sy, 22, slotH], P.gold, P.orange, arenaA * slotDim, {
      dir: 'y',
      line: P.gold,
      st: 1.0,
      fillAlpha: 0.92,
      main: false,
    });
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
  stream(g, f, at(b, 'atomic'), toRecv, 58, 2, P.gold, pAtom, 5, 5);
  ink(g, 'Atomic Load', 1248, flowY - 22, 20, pAtom, P.gold);

  lume(g, [1335, flowY - 52, 175, 104], P.blue, P.lightCyan, recvA, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.2,
    fillAlpha: 0.88,
  });
  ink(g, 'Receiver WG', 1422, flowY - 12, 22, recvA, P.bg, 'center', 'anchor', 700);
  ink(g, '接收工作组', 1422, flowY + 18, 20, recvA, P.bg, 'center', 'gloss', 700);

  if (pNorm > 0.01) {
    g.line([1518, flowY, 1582, flowY], P.green, 2.4, pNorm, true);
    lume(g, [1590, flowY - 52, 165, 104], P.cyan, P.green, pNorm, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      fillAlpha: 0.88,
    });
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
  const r0A = clamp(0.35 * intro + 0.65 * pIndex);

  ink(g, 'Rank 0', 375, yR0 + 26, 26, r0A, P.gold, 'right', 'anchor', 700);
  ink(g, 'Dedicated Indexer', 375, yR0 + 60, 21, r0A, P.white, 'right');
  ink(g, '68 层索引 + 压缩缓存', 375, yR0 + 94, 20, r0A * clamp(0.35 + 0.65 * pLayers), P.gloss, 'right', 'gloss');

  // Layer n-1 on Rank 0 (quiet context)
  lume(g, [c0x + 18, yR0 + 18, 175, 96], P.gold, P.orange, r0A * 0.28, {
    dir: 'x',
    line: P.gold,
    st: 1.0,
    fillAlpha: 0.72,
    main: false,
  });
  tex(g, '\\text{Idx } n', c0x + 105, yR0 + 66, 22, {a: r0A * 0.45, color: P.white});
  lume(g, [c0x + 205, yR0 + 18, 175, 96], P.purple, P.magenta, r0A * 0.28, {
    dir: 'x',
    line: P.purple,
    st: 1.0,
    fillAlpha: 0.72,
    main: false,
  });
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

  // Idx n+1 luminous gold -> orange tile
  const idxX = c1x + 112;
  lume(g, [idxX, yR0 + 14, 158, 104], P.gold, P.orange, r0Hero * clamp(0.35 + 0.65 * pScores), {
    dir: 'x',
    line: P.gold,
    st: 1.25,
    fillAlpha: 0.9,
  });
  tex(g, '\\text{Idx } n+1', idxX + 79, yR0 + 52, 24, {a: r0Hero * clamp(0.35 + 0.65 * pScores), color: P.bg});
  ink(g, '抢先索引打分', idxX + 79, yR0 + 88, 20, r0Hero * pScores, P.bg, 'center', 'gloss', 700);

  // Idle MoE WGs -> Exact Top-128 luminous purple -> magenta tile
  const topX = idxX + 170;
  lume(g, [topX, yR0 + 14, 174, 104], P.purple, P.magenta, r0Hero * clamp(0.25 + 0.75 * pTop), {
    dir: 'x',
    line: P.purple,
    st: 1.25,
    fillAlpha: 0.88,
  });
  ink(g, 'Exact Top-128', topX + 87, yR0 + 48, 22, r0Hero * pTop, P.white, 'center', 'anchor', 700);
  ink(g, 'Idle MoE WGs', topX + 87, yR0 + 80, 20, r0Hero * pIdle * 0.92, P.white);
  ink(g, '空闲工作组选块', topX + 87, yR0 + 106, 18, r0Hero * pIdle * 0.85, P.gold, 'center', 'source');

  // Layer n+1 on Rank 0 (quiet next-step preview)
  lume(g, [c2x + 18, yR0 + 18, 180, 96], P.gold, P.orange, r0A * 0.24, {
    dir: 'x',
    line: P.gold,
    st: 1.0,
    fillAlpha: 0.64,
    main: false,
  });
  tex(g, '\\text{Idx } n+2', c2x + 108, yR0 + 66, 22, {a: r0A * 0.4, color: P.white});

  // ── Diagonal Cross-Rank Push Arrow (Layer n Top-128 -> Layer n+1 Main Arena) ──
  const pushPts = bezPts([topX + 95, yR0 + 124], [topX + 110, 470], [c2x - 10, 455], [c2x + 26, 540], 34);
  if (pPush > 0.01) {
    g.path(trace(pushPts, pPush), P.gold, 3.2, pPush, true);
    g.line([c2x + 16, 526, c2x + 26, 542], P.gold, 3.2, pPush);
    g.line([c2x + 38, 528, c2x + 26, 542], P.gold, 3.2, pPush);
    // Restrained focal glow = 6 on the cross-rank 128 Block IDs pulse
    stream(g, f, at(b, 'push'), pushPts, 64, 2, P.gold, pPush, 5.8, 6);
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
    lume(g, [lx, yM + 20, lw, 118], P.blue, P.lightCyan, mA * mainCtxDim, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.15,
      fillAlpha: 0.84,
    });
    ink(g, 'Attn', lx + lw * 0.5, yM + 79, 22, mA * mainCtxDim, P.white);
    lume(g, [lx + lw + 12, yM + 20, lw, 118], P.blue, P.green, mA * mainCtxDim, {
      dir: 'x',
      line: P.green,
      st: 1.15,
      fillAlpha: 0.84,
    });
    ink(g, 'MoE', lx + lw + 12 + lw * 0.5, yM + 79, 22, mA * mainCtxDim, P.white);
  }

  // Layer n+1 on Ranks 1–7: Parallel Producer Prefetch + Consumer Norm/Proj Overlap
  const n1X = c2x + 18;
  const n1W = c3x - n1X - 10;
  const prodLaneA = mA * clamp(0.28 + 0.72 * pProd);
  const consLaneA = mA * clamp(0.28 + 0.72 * pCons);

  // Producer sub-lane (top half): Block IDs ready at t=0 -> Prefetch 2,048 Tokens
  const prefW = mix(110, n1W * 0.72, pPref);
  lume(g, [n1X, yM + 6, prefW, 74], P.gold, P.orange, prodLaneA, {
    dir: 'x',
    line: P.gold,
    st: 1.25,
    fillAlpha: 0.9,
  });
  ink(g, 'Prefetch 2,048 Tokens', n1X + prefW * 0.5, yM + 32, 20, prodLaneA * pTok, P.bg, 'center', 'anchor', 700);
  ink(g, '生产者预取召回词元', n1X + prefW * 0.5, yM + 58, 18, prodLaneA * pTok, P.bg, 'center', 'source', 700);

  // Consumer sub-lane (bottom half): Simultaneous RMSNorm + QKV Projection -> MSA2
  const normW = n1W * 0.72;
  lume(g, [n1X, yM + 92, normW, 74], P.blue, P.lightCyan, consLaneA, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.25,
    fillAlpha: 0.88,
  });
  ink(g, 'RMSNorm + QKV Proj', n1X + normW * 0.5, yM + 118, 20, consLaneA * pNorm, P.bg, 'center', 'anchor', 700);
  ink(g, '消费者归一化与投影', n1X + normW * 0.5, yM + 144, 18, consLaneA * pNorm, P.bg, 'center', 'source', 700);

  // Joined MSA2 Sparse Attention block right after prefetch finishes
  lume(g, [n1X + normW + 10, yM + 6, n1W - normW - 10, 160], P.cyan, P.green, clamp(pTok * 0.5 + pNorm * 0.5), {
    dir: 'y',
    line: P.green,
    st: 1.25,
    fillAlpha: 0.88,
  });
  ink(g, 'MSA2', n1X + normW + 10 + (n1W - normW - 10) * 0.5, yM + 86, 22, clamp(pTok * 0.5 + pNorm * 0.5), P.bg, 'center', 'anchor', 700);

  // Bottom Manim brace spotlighting exact overlap
  if (pNorm > 0.02) {
    surround(g, [n1X - 5, yM, normW + 10, 172], P.gold, pNorm * 0.9, 1.6);
    braceH(g, n1X, n1X + normW, yM + 180, 1, P.gold, pNorm, 12);
    ink(g, 'Full Prefetch Overlap (零等待并行隐藏)', n1X + normW * 0.5, yM + 214, 20, pNorm, P.gold);
  }
};
