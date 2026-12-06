// Act 7.7–7.12: 7 nm EDA, Full-Circle Silicon Question, FPGA + MiniMax-H3 Climax,
// §7 Candid Limitations (1–8), and the Epic Two-Part Grand Synthesis Finale.
import {drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  arc,
  arrowHead,
  bezPts,
  check,
  clamp,
  cycle,
  dial,
  fmt,
  glassPanel,
  hash,
  ink,
  intervals,
  lin,
  mix,
  ramp,
  sceneHeader,
  stream,
  tagPill,
  trace,
  type XY,
} from './kit';

// ── 7.7 · eda_analog_and_digital_7nm (frames=2296, stable=[1072, 1952]) ──────
export function edaAnalogAndDigital7nm(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Analog & Digital 7 nm EDA · 模拟迁移与 7 nm 数字全流程', '§6.6.5 · pp. 63–64', a0, P.cyan);

  // ── Upper Highway: Analog IC Migration via PyAether (Aether + ALPS) ────────
  const anLit = ramp(f, 474, 34);
  const anA = a0 * mix(0.42, 1, anLit);
  glassPanel(g, [105, 118, 1710, 314], P.cyan, anA, {fillAlpha: 0.24, glow: 8 * anLit, topBar: true});
  ink(g, 'Analog IC Highway · 模拟电路自动迁移', 138, 156, 25, anA, P.cyan, 'left', 'anchor', 700);
  ink(g, 'Empyrean PyAether (Aether + ALPS)', 1782, 156, 21, anA * ramp(f, 576, 28), P.lightCyan, 'right', 'anchor', 700);

  // Left: Stylized analog differential amplifier schematic (x=148..460, y=196..396)
  {
    const sx = 148, sy = 200;
    glassPanel(g, [sx, sy, 300, 196], P.blue, anA, {fillAlpha: 0.26, main: false});
    const cx = sx + 150, cy = sy + 98;
    // Supply rail & ground rail
    g.line([cx - 88, cy - 62, cx + 88, cy - 62], P.gold, 2, anA * 0.9);
    g.line([cx - 48, cy + 64, cx + 48, cy + 64], P.axis, 2, anA * 0.85);
    // Differential transistor branches
    for (const side of [-1, 1]) {
      const bx = cx + side * 46;
      g.line([bx, cy - 62, bx, cy - 22], P.cyan, 2, anA);
      g.rect([bx - 12, cy - 22, 24, 34], P.lightCyan, 1.8, anA);
      g.line([bx, cy + 12, bx, cy + 40], P.cyan, 2, anA);
      g.line([bx, cy + 40, cx, cy + 40], P.cyan, 2, anA);
      // Gate lead
      g.line([bx + side * 12, cy - 5, bx + side * 44, cy - 5], P.gold, 2, anA);
      g.dot(bx + side * 44, cy - 5, 4, P.gold, anA);
    }
    g.line([cx, cy + 40, cx, cy + 64], P.cyan, 2, anA);
    ink(g, 'Open-Source Schematic', cx, sy + 174, 19, anA * 0.88, P.gloss, 'center', 'source');
  }

  // Center: PyAether Bridge (x=548..958, y=218..378)
  {
    const pyLit = ramp(f, 642, 34);
    const laneIn = bezPts([448, 298], [490, 298], [510, 298], [548, 298], 20);
    g.path(laneIn, P.cyan, 2.8, anA, false, false, 6);
    stream(g, f, 540, laneIn, 75, 2, P.cyan, anA * 0.95, 5);

    glassPanel(g, [548, 214, 408, 168], P.gold, anA * mix(0.5, 1, pyLit), {
      fillAlpha: 0.30, glow: 10 * pyLit, main: false,
    });
    ink(g, 'PyAether Engine', 752, 256, 28, anA, P.gold, 'center', 'anchor', 700);
    tagPill(g, [584, 292, 152, 42], 'Aether', P.cyan, anA * ramp(f, 708, 24), {size: 21, textColor: P.cyan, glow: 4});
    ink(g, '+', 752, 313, 24, anA, P.white, 'center', 'anchor', 700);
    tagPill(g, [768, 292, 152, 42], 'ALPS', P.green, anA * ramp(f, 750, 24), {size: 21, textColor: P.green, glow: 4});
    ink(g, 'Cross-Process Migration · 跨工艺迁移', 752, 356, 19, anA * 0.88, P.gloss, 'center', 'source');

    const laneOut = bezPts([956, 298], [1002, 298], [1024, 298], [1068, 298], 20);
    g.path(laneOut, P.gold, 2.8, anA * pyLit, false, false, 8 * pyLit);
    stream(g, f, 780, laneOut, 75, 2, P.gold, anA * pyLit, 5);
  }

  // Right: 200 Migrated Topologies + 10x20 Micro-Grid (x=1068..1782, y=200..396)
  {
    const mLit = ramp(f, 888, 60);
    glassPanel(g, [1068, 200, 714, 196], P.green, anA * mix(0.45, 1, mLit), {
      fillAlpha: 0.28, glow: 8 * mLit, main: false,
    });
    const countVal = Math.round(mix(0, 200, ramp(f, 888, 72)));
    ink(g, fmt(countVal), 1200, 266, 62, anA, P.gold, 'center', 'number', 700);
    ink(g, 'Analog Topologies', 1200, 326, 22, anA, P.white, 'center', 'anchor', 700);
    ink(g, '开源模拟拓扑迁移', 1200, 360, 20, anA * 0.9, P.green);

    // 10x20 matrix = 200 cells smoothly illuminating
    const gx = 1356, gy = 224, gw = 400, gh = 152;
    const colsN = 20, rowsN = 10;
    const cellW = gw / colsN, cellH = gh / rowsN;
    for (let r = 0; r < rowsN; r++) {
      for (let c = 0; c < colsN; c++) {
        const idx = r * colsN + c;
        const lit = clamp(mLit * 200 - idx);
        g.dot(
          gx + (c + 0.5) * cellW,
          gy + (r + 0.5) * cellH,
          mix(2.2, 4.2, lit),
          idx % 7 === 0 ? P.gold : P.green,
          anA * mix(0.22, 0.95, lit),
        );
      }
    }
  }

  // ── Lower Highway: Digital 7-Tool RTL-to-GDS Suite on ASAP7 7 nm PDK ───────
  const dgLit = ramp(f, 1194, 34);
  const dgA = a0 * mix(0.38, 1, dgLit);
  glassPanel(g, [105, 462, 1710, 384], P.purple, dgA, {fillAlpha: 0.24, glow: 10 * dgLit, topBar: true});
  ink(g, 'Digital 7 nm RTL-to-GDS Highway · 华大九天 7 工具数字全流程', 138, 502, 25, dgA, P.purple, 'left', 'anchor', 700);
  ink(g, 'Empyrean 7-Tool Suite', 1782, 502, 21, dgA * ramp(f, 1362, 28), P.gold, 'right', 'anchor', 700);

  const edaTools = [
    {name: 'HimaSim', role: 'Simulation', f0: 1452, col: P.cyan},
    {name: 'HimaSyn', role: 'Synthesis', f0: 1506, col: P.lightCyan},
    {name: 'HimaPDX', role: 'Place & Route', f0: 1596, col: P.blue},
    {name: 'HimaFormal', role: 'Formal Verif', f0: 1620, col: P.purple},
    {name: 'HimaTime', role: 'Static Timing', f0: 1668, col: P.gold},
    {name: 'RCExplorer', role: 'RC Extract', f0: 1776, col: P.orange},
    {name: 'Argus', role: 'DRC Signoff', f0: 1818, col: P.green},
  ] as const;

  const nodeW = 212, nodeH = 128, nodeGap = 24, startX = 140, nodeY = 550;
  edaTools.forEach((tool, idx) => {
    const nx = startX + idx * (nodeW + nodeGap);
    const tl = ramp(f, tool.f0, 30);
    const na = dgA * mix(0.36, 1, tl);
    glassPanel(g, [nx, nodeY, nodeW, nodeH], tool.col, na, {
      fillAlpha: 0.34, glow: 10 * tl, st: 1.8, main: false,
    });
    g.data([nx, nodeY, nodeW, 4], tool.col, na, 6 * tl);
    ink(g, `0${idx + 1}`, nx + 18, nodeY + 28, 20, na * 0.85, tool.col, 'left', 'number', 700);
    ink(g, tool.name, nx + nodeW / 2, nodeY + 66, 23, na, P.white, 'center', 'anchor', 700);
    ink(g, tool.role, nx + nodeW / 2, nodeY + 102, 19, na * 0.9, P.gloss, 'center', 'source');

    if (idx < edaTools.length - 1) {
      const cA = dgA * mix(0.3, 1, tl);
      g.line([nx + nodeW, nodeY + nodeH / 2, nx + nodeW + nodeGap, nodeY + nodeH / 2], tool.col, 2.4, cA, true);
    }
  });

  // Bottom Target PDK Strip: ASAP7 7 nm PDK · Multi-Million-Gate RTL-to-GDS (y=720..812)
  const pdkLit = ramp(f, 1914, 34);
  const pdkA = dgA * mix(0.38, 1, pdkLit);
  glassPanel(g, [140, 718, 1640, 96], P.gold, pdkA, {fillAlpha: 0.30, glow: 12 * pdkLit, main: false});
  ink(g, 'ASAP7 7 nm PDK', 200, 766, 30, pdkA, P.gold, 'left', 'number', 700);
  ink(g, 'Multi-Million-Gate RTL-to-GDS · 7 nm 工艺数百万门级芯片全流程', 520, 766, 24, pdkA, P.white, 'left', 'anchor', 700);
  check(g, 1732, 766, 26, P.green, pdkA * ramp(f, 2112, 28));
}

// ── 7.8 · model_designs_own_hardware_question (kind=question, frames=1709, hold=180) ──
// CRITICAL: story.ts paints countdown arc at (960, 831) r=34 -> leave center y=780..890 100% CLEAR!
export function modelDesignsOwnHardwareQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 420]);

  sceneHeader(g, 'Full-Circle Silicon Question · 终极闭环之问', 'Part 1 ↔ Part 2 · p. 64', a0, P.gold);

  // Left Anchor: Part 1 Silicon-Aware Architecture (x=115..555, y=240..560)
  const p1A = a0 * mix(0.45, 1, ramp(f, 306, 32));
  glassPanel(g, [115, 246, 430, 310], P.cyan, p1A, {fillAlpha: 0.30, glow: 8 * ramp(f, 480, 36), topBar: true});
  tagPill(g, [148, 272, 130, 34], 'PART 1', P.cyan, p1A, {size: 20, textColor: P.cyan, glow: 0});
  ink(g, 'Silicon-Aware', 148, 342, 32, p1A, P.white, 'left', 'anchor', 700);
  ink(g, '为硅片约束而生的架构', 148, 384, 21, p1A, P.cyan, 'left');
  ink(g, '· MiniMax Sparse Attention', 148, 438, 21, p1A * ramp(f, 696, 28), P.white, 'left');
  ink(g, '· HBM & Power Wall Co-Design', 148, 478, 20, p1A * 0.9, P.gloss, 'left');
  ink(g, '· 适配底层算力与显存墙', 148, 518, 20, p1A * 0.88, P.gloss, 'left');

  // Right Anchor: Part 2 7 nm Autonomous EDA (x=1375..1805, y=246..556)
  const p2Lit = ramp(f, 864, 34);
  const p2A = a0 * mix(0.35, 1, p2Lit);
  glassPanel(g, [1375, 246, 430, 310], P.purple, p2A, {fillAlpha: 0.30, glow: 8 * p2Lit, topBar: true});
  tagPill(g, [1408, 272, 130, 34], 'PART 2', P.purple, p2A, {size: 20, textColor: P.purple, glow: 0});
  ink(g, 'Silicon-Design', 1408, 342, 32, p2A, P.white, 'left', 'anchor', 700);
  ink(g, '反过来自主设计芯片', 1408, 384, 21, p2A, P.purple, 'left');
  ink(g, '· 7-Tool 7 nm EDA Flow', 1408, 438, 21, p2A * ramp(f, 948, 28), P.white, 'left');
  ink(g, '· Formal Verify & Tapeout', 1408, 478, 20, p2A * 0.9, P.gloss, 'left');
  ink(g, '· 驱动工业级数字后端全链', 1408, 518, 20, p2A * 0.88, P.gloss, 'left');

  // Golden Full-Circle Symmetry Loops (Upper arc: Part 1 -> Part 2, Lower arc: Part 2 -> Center Die)
  const loopT = ramp(f, 162, 120);
  const upperArc = bezPts([330, 246], [560, 118], [1360, 118], [1590, 246], 48);
  g.path(trace(upperArc, loopT), P.gold, 3, a0 * 0.85, true, false, 10 * loopT);
  stream(g, f, 260, upperArc, 130, 2, P.gold, a0 * 0.9, 5.5);

  // Connecting beams into Center Glowing Silicon Die
  const inLeft = bezPts([545, 401], [660, 401], [720, 401], [812, 401], 24);
  const inRight = bezPts([1375, 401], [1260, 401], [1200, 401], [1108, 401], 24);
  const beamT = ramp(f, 1080, 48);
  g.path(trace(inLeft, beamT), P.cyan, 2.8, a0 * 0.85, false, false, 8 * beamT);
  g.path(trace(inRight, beamT), P.purple, 2.8, p2A * 0.9, false, false, 8 * beamT);
  stream(g, f, 1120, inLeft, 80, 2, P.cyan, a0 * beamT, 5);
  stream(g, f, 1120, inRight, 80, 2, P.purple, p2A * beamT, 5);

  // Center Hero: Glowing MSA Accelerator Silicon Die with Hovering Golden "?" (cx=960, cy=401)
  const dieLit = ramp(f, 1128, 42);
  const dieA = a0 * mix(0.45, 1, dieLit);
  const dieS = 268;
  const dx = 960 - dieS / 2, dy = 401 - dieS / 2;
  // Die perimeter bond pins (4 sides)
  for (let k = 0; k < 7; k++) {
    const off = 32 + k * 34;
    g.line([dx + off, dy - 18, dx + off, dy], P.gold, 2.4, dieA * 0.85);
    g.line([dx + off, dy + dieS, dx + off, dy + dieS + 18], P.gold, 2.4, dieA * 0.85);
    g.line([dx - 18, dy + off, dx, dy + off], P.gold, 2.4, dieA * 0.85);
    g.line([dx + dieS, dy + off, dx + dieS + 18, dy + off], P.gold, 2.4, dieA * 0.85);
  }
  glassPanel(g, [dx, dy, dieS, dieS], P.gold, dieA, {fillAlpha: 0.30, glow: 14 * dieLit, st: 2.4, main: true});
  // Subtle internal MSA sparse matrix grid inside the silicon die
  for (let i = 1; i < 4; i++) {
    g.line([dx + (dieS * i) / 4, dy + 16, dx + (dieS * i) / 4, dy + dieS - 16], P.axis, 1, dieA * 0.32);
    g.line([dx + 16, dy + (dieS * i) / 4, dx + dieS - 16, dy + (dieS * i) / 4], P.axis, 1, dieA * 0.32);
  }
  const qPulse = 0.85 + 0.15 * Math.sin(f / 18);
  ink(g, '?', 960, 396, 116, dieA * qPulse, P.gold, 'center', 'question', 700);
  ink(g, 'MSA Accelerator', 960, dy + dieS - 28, 22, dieA, P.white, 'center', 'anchor', 700);

  // Two crisp bilingual question lines placed strictly ABOVE y=745 (leaving y=780..890 completely clear for countdown arc!)
  const q1A = ramp(f, 1146, 32);
  const q2A = ramp(f, 1480, 32);
  ink(
    g,
    'Can M4 design & bring up a real MSA hardware accelerator? · 能否自造 MSA 硬件加速器？',
    960,
    672,
    25,
    a0 * mix(0.35, 1, q1A),
    P.white,
    'center',
    'question',
    700,
  );
  ink(
    g,
    'And execute a live foundation model on its own silicon? · 并在实卡跑通基础大模型？',
    960,
    724,
    25,
    a0 * mix(0.28, 1, q2A),
    P.gold,
    'center',
    'question',
    700,
  );
}

// ── 7.9 · msa_fpga_runs_minimax_h3_reveal (frames=2787, stable=[1294, 2369]) ──
// GRAND CLIMAX REVEAL: 3D Glowing FPGA Silicon Die + Live MiniMax-H3 (33.1B DiT, BF16) Video & Stereo Audio
export function msaFpgaRunsMinimaxH3Reveal(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Self-Designed MSA Silicon · 自造芯片实卡跑通大模型', '§6.6.5 Climax · p. 64', a0, P.gold);

  // ── Left–Center Hero: 3D Glowing FPGA Silicon Board & Die ──────────────────
  const fpgaLit = ramp(f, 324, 48);
  const fpgaA = a0 * mix(0.45, 1, fpgaLit);
  const camF = makeCam3D({
    yaw: -0.62 + 0.09 * Math.sin(f / 140),
    pitch: 0.44,
    dist: 5.3,
    cx: 560,
    cy: 368,
    scale: 680,
  });

  // 3D PCB Carrier Grid
  drawGrid3D(g, camF, {
    xRange: [-2.1, 2.1],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.42,
    stepY: 0.48,
    color: P.green,
    borderColor: P.cyan,
    a: fpgaA * 0.34,
    borderAlpha: fpgaA * 0.85,
    main: true,
  });

  // 3D Extruded Silicon Die Package + Glowing MSA Compute Core via drawSurfaces3D
  drawSurfaces3D(g, camF, [
    // Substrate layer
    {
      fn: (u, v) => [u, v, 0.16] as Vec3,
      uRange: [-1.25, 1.25],
      vRange: [-0.95, 0.95],
      opts: {nu: 6, nv: 6, color: P.blue, color2: P.bg, wireColor: P.cyan, wireSt: 0.9, a: fpgaA * 0.58, main: true},
    },
    // Top glowing MSA Silicon Die with subtle live compute ripple
    {
      fn: (u, v) => [u, v, 0.38 + 0.04 * Math.sin(u * 4 + f / 18) * Math.cos(v * 4)] as Vec3,
      uRange: [-0.78, 0.78],
      vRange: [-0.62, 0.62],
      opts: {nu: 8, nv: 8, color: P.gold, color2: P.cyan, wireColor: P.gold, wireSt: 1.0, a: fpgaA * 0.76, main: true},
    },
  ]);

  // Glowing 3D signal traces radiating from the silicon die to PCB edge connectors
  for (let k = -2; k <= 2; k++) {
    const v = k * 0.24;
    const tracePts: Vec3[] = [
      [0.78, v, 0.36],
      [1.25, v * 1.1, 0.16],
      [2.05, v * 1.35, 0.02],
    ];
    drawCurve3D(g, camF, tracePts, P.gold, {st: 2.2, a: fpgaA * 0.85, glow: 8 * fpgaLit});
  }

  // Hardware Platform Pills cleanly below the 3D board (y=588..636)
  const brdA = a0 * mix(0.35, 1, ramp(f, 642, 32));
  tagPill(g, [130, 588, 396, 46], 'AMD Alveo V80 FPGA', P.gold, brdA, {
    size: 22, textColor: P.gold, glow: 8 * ramp(f, 666, 28),
  });
  tagPill(g, [554, 588, 436, 46], 'VeriTiger-QV19P FPGA', P.cyan, brdA * ramp(f, 756, 28), {
    size: 22, textColor: P.cyan, glow: 8 * ramp(f, 798, 28),
  });

  // Three Locked Physical Silicon Metrics along bottom-left (y=668..838, 3 cards w=282 gap=21)
  const siliconMetrics = [
    {x: 110, f0: 996, val: '100 MHz', en: 'Timing Closed', zh: '物理时序闭合', col: P.gold},
    {x: 413, f0: 1134, val: '49.2M', en: 'Bit-Exact Vectors', zh: '比特精确测试向量', col: P.green},
    {x: 716, f0: 1362, val: '136 μs', en: '32K Attn Layer', zh: '单层稀疏注意力', col: P.cyan},
  ] as const;
  siliconMetrics.forEach((m) => {
    const ml = ramp(f, m.f0, 32);
    const ma = a0 * mix(0.32, 1, ml);
    glassPanel(g, [m.x, 668, 282, 168], m.col, ma, {fillAlpha: 0.30, glow: 10 * ml, topBar: true});
    ink(g, m.val, m.x + 141, 722, 38, ma, m.col, 'center', 'number', 700);
    ink(g, m.en, m.x + 141, 768, 21, ma, P.white, 'center', 'anchor', 700);
    ink(g, m.zh, m.x + 141, 804, 19, ma * 0.9, P.gloss, 'center', 'source');
  });

  // ── High-Speed PCIe / Interconnect Bus to Live GPU + MiniMax-H3 Rig ────────
  const gpuLit = ramp(f, 1632, 36);
  const busTop = bezPts([896, 336], [1005, 336], [1035, 250], [1136, 250], 28);
  const busBot = bezPts([896, 390], [1005, 390], [1035, 300], [1136, 300], 28);
  g.path(trace(busTop, gpuLit), P.gold, 3, a0 * mix(0.25, 1, gpuLit), false, false, 10 * gpuLit);
  g.path(trace(busBot, gpuLit), P.cyan, 3, a0 * mix(0.25, 1, gpuLit), false, false, 10 * gpuLit);
  stream(g, f, 1660, busTop, 68, 3, P.gold, a0 * gpuLit, 5.5);
  stream(g, f, 1680, busBot, 68, 3, P.cyan, a0 * gpuLit, 5.5);

  // ── Right Panel: Live GPU Co-Execution -> MiniMax-H3 (33.1B DiT, BF16) ─────
  const h3Lit = ramp(f, 1920, 36);
  const rigA = a0 * mix(0.32, 1, gpuLit);
  glassPanel(g, [1138, 126, 677, 212], P.purple, rigA, {fillAlpha: 0.30, glow: 12 * h3Lit, topBar: true});
  tagPill(g, [1166, 152, 236, 34], 'FPGA + GPU LIVE', P.gold, rigA, {size: 20, textColor: P.gold, glow: 6 * gpuLit});
  ink(g, 'Open-Weight Inference', 1786, 169, 20, rigA * 0.88, P.gloss, 'right');
  ink(g, 'MiniMax-H3', 1476, 232, 42, rigA * mix(0.45, 1, h3Lit), P.white, 'center', 'anchor', 700);
  ink(g, '33.1B DiT · BF16 · Diffusion Transformer', 1476, 282, 24, rigA * ramp(f, 2076, 30), P.purple, 'center', 'number', 700);
  ink(g, '自研 FPGA 与 GPU 联调实跑开源大模型', 1476, 316, 19, rigA * 0.9, P.gloss, 'center', 'source');

  // Vertical Data Ribbon from MiniMax-H3 into Verified Multimodal Video Viewport
  const vidLit = ramp(f, 2310, 38);
  g.zoomRibbon([1360, 1592, 338], [1310, 1642, 390], P.purple, {
    fill2: P.cyan, line: P.gold, st: 1.8, a: rigA * mix(0.3, 1, vidLit), fillAlpha: 0.28, t: mix(0.3, 1, vidLit), main: false,
  });

  // Lower Right Monitor: Verified 960x544, 5.17 s Video + Synchronized Stereo Audio (y=390..836)
  const monA = a0 * mix(0.30, 1, vidLit);
  glassPanel(g, [1138, 390, 677, 446], P.cyan, monA, {fillAlpha: 0.28, glow: 12 * vidLit, topBar: true});
  ink(g, 'Verified Live Output · 实测校验音视频输出', 1168, 426, 22, monA, P.cyan, 'left', 'anchor', 700);
  check(g, 1780, 426, 24, P.green, monA * ramp(f, 2364, 28));

  // Stylized 16:9 Cinema Frame Viewport (960x544 ratio: 448x252 -> scaled cleanly to 416x234)
  const vx = 1268, vy = 456, vw = 416, vh = 200;
  g.gradRect([vx, vy, vw, vh], P.purple, P.bg, {dir: 'y', a: monA * 0.36, line: P.gold, st: 2, glow: 8 * vidLit, main: false});
  // Animated luminous harmonic video frame inside the viewport
  for (let layer = 0; layer < 3; layer++) {
    const pts: XY[] = Array.from({length: 32}, (_, i) => {
      const u = i / 31;
      const yWave = vy + vh * 0.56 - (26 + layer * 14) * Math.sin(u * Math.PI) * (0.65 + 0.35 * Math.sin(u * 8 - f / 24 + layer));
      return [vx + 16 + u * (vw - 32), yWave] as XY;
    });
    g.path(pts, layer === 0 ? P.gold : layer === 1 ? P.cyan : P.pink, 2.2, monA * 0.85, false, false, 6);
  }
  // Crisp playback progress rail along bottom of viewport
  const playU = lin(f, 2350, 410);
  g.line([vx + 18, vy + vh - 18, vx + vw - 18, vy + vh - 18], P.axis, 3, monA * 0.65);
  g.line([vx + 18, vy + vh - 18, mix(vx + 18, vx + vw - 18, playU), vy + vh - 18], P.gold, 3.5, monA);

  // Resolution & Duration Readout (y=692)
  ink(g, '960×544 · 5.17 s Video', 1476, 692, 30, monA * ramp(f, 2406, 28), P.gold, 'center', 'number', 700);

  // Synchronized Stereo Audio Waveforms (L & R channels at y=744 and y=776)
  const audA = monA * ramp(f, 2652, 28);
  for (const [chIdx, chCol, chLbl, chY] of [
    [0, P.cyan, 'L', 742],
    [1, P.gold, 'R', 776],
  ] as const) {
    ink(g, chLbl, 1178, chY, 19, audA, chCol, 'center', 'source', 700);
    const wPts: XY[] = Array.from({length: 44}, (_, i) => {
      const u = i / 43;
      const env = Math.sin(u * Math.PI);
      const amp = env * 11 * Math.sin(u * 28 - f / 10 + chIdx * 1.4);
      return [1206 + u * 572, chY + amp] as XY;
    });
    g.path(wPts, chCol, 2, audA * 0.9, false, false, 4);
  }
  ink(g, 'Synchronized Stereo Audio · 同步立体声', 1476, 812, 20, audA, P.white);
}

// ── 7.10 · limitations_scaling_and_gaps (frames=2009, stable=[940, 1708]) ────
export function limitationsScalingAndGaps(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, '§7 Candid Limitations (1–4) · 坦诚局限（上）', 'pp. 64–65', a0, P.blue);

  const xs = [110, 985] as const;
  const ys = [126, 496] as const;
  const cw = 825, ch = 342;

  // Card 1: Pre-Training Scale & Domain Coverage (f=198)
  {
    const x = xs[0], y = ys[0];
    const lit = ramp(f, 198, 34);
    const a = a0 * mix(0.42, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.blue, a, {fillAlpha: 0.26, glow: 6 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '01', P.blue, a, {size: 22, textColor: P.lightCyan, glow: 0});
    ink(g, 'Pre-Training Scale & Coverage', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '预训练规模与领域覆盖缺口', x + 108, y + 78, 20, a * 0.9, P.lightCyan, 'left');

    // Visual: Corpus scale headroom gauge (M4 vs larger frontier corpora)
    const bx = x + 36, bw = cw - 72, by = y + 132;
    g.gradRect([bx, by, bw * 0.62 * mix(0.3, 1, lit), 34], P.blue, P.cyan, {dir: 'x', a: a * 0.40, line: P.cyan, st: 1.6, main: false});
    g.rect([bx + bw * 0.62, by, bw * 0.38, 34], P.gold, 1.6, a * 0.78, false, true);
    ink(g, 'Current Corpus', bx + 16, by + 17, 19, a, P.white, 'left', 'source', 700);
    ink(g, 'Frontier Headroom →', bx + bw - 14, by + 17, 19, a, P.gold, 'right', 'source', 700);

    ink(g, 'Headroom remains versus larger frontier pre-training corpora', x + 36, y + 236, 21, a, P.white, 'left');
    ink(g, '对比更大规模前沿数据，预训练体量与领域覆盖仍有空间', x + 36, y + 282, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 2: Mid-Training Data & Stage Eval Gaps (f=546)
  {
    const x = xs[1], y = ys[0];
    const lit = ramp(f, 546, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.lightCyan, a, {fillAlpha: 0.26, glow: 6 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '02', P.lightCyan, a, {size: 22, textColor: P.lightCyan, glow: 0});
    ink(g, 'Mid-Training Data & Stage Evals', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '中训数据体量与分阶段评估覆盖不足', x + 108, y + 78, 20, a * 0.9, P.lightCyan, 'left');

    // Visual: 4-stage pipeline where mid-training eval checkpoints show dashed incomplete boxes
    const stages = ['Pre-Train', 'Mid-Train', 'SFT', 'RL'] as const;
    for (let i = 0; i < 4; i++) {
      const sx = x + 36 + i * 194, sy = y + 128;
      const incomplete = i === 1 || i === 2;
      g.rect([sx, sy, 166, 48], incomplete ? P.gold : P.lightCyan, 1.8, a * (incomplete ? 0.9 : 0.7), false, incomplete);
      ink(g, stages[i], sx + 83, sy + 24, 20, a, incomplete ? P.gold : P.white, 'center', 'anchor', 700);
      if (i < 3) g.line([sx + 166, sy + 24, sx + 194, sy + 24], P.axis, 2, a * 0.75, true);
    }

    ink(g, 'Mid-training data scale & pipeline-stage evals remain incomplete', x + 36, y + 236, 21, a, P.white, 'left');
    ink(g, '中训阶段数据扩张与逐阶段消融评测仍有缺口', x + 36, y + 282, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 3: Proprietary Coding Frontier Gap (f=900)
  {
    const x = xs[0], y = ys[1];
    const lit = ramp(f, 900, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.gold, a, {fillAlpha: 0.26, glow: 8 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '03', P.gold, a, {size: 22, textColor: P.gold, glow: 0});
    ink(g, 'Proprietary Coding Frontier Gap', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '软件工程距顶尖闭源前沿仍有剩余差距', x + 108, y + 78, 20, a * 0.9, P.gold, 'left');

    // Visual: Table 2 open M4 vs top proprietary SWE ceiling bar with explicit delta arrow
    const bx = x + 36, bw = cw - 72;
    g.gradRect([bx, y + 124, bw * 0.84 * mix(0.35, 1, lit), 26], P.axis, P.bg, {dir: 'x', a: a * 0.34, line: P.gloss, st: 1.4, main: false});
    ink(g, 'Top Proprietary SWE', bx + 14, y + 137, 18, a * 0.9, P.gloss, 'left', 'source');
    g.gradRect([bx, y + 162, bw * 0.72 * mix(0.35, 1, lit), 26], P.gold, P.blue, {dir: 'x', a: a * 0.42, line: P.gold, st: 1.8, main: false});
    ink(g, 'MiniMax-M4 (Table 2)', bx + 14, y + 175, 18, a, P.white, 'left', 'source', 700);
    g.line([bx + bw * 0.72, y + 175, bx + bw * 0.84, y + 175], P.orange, 2.5, a * lit, true);
    ink(g, 'Gap', bx + bw * 0.86, y + 175, 19, a * lit, P.orange, 'left', 'source', 700);

    ink(g, 'Table 2 confirms a real remaining gap in complex SWE', x + 36, y + 242, 21, a, P.white, 'left');
    ink(g, '复杂仓库级软件工程与顶尖闭源模型仍存在真实差距', x + 36, y + 286, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 4: Effort Allocation & Claim–Artifact Consistency (f=1308)
  {
    const x = xs[1], y = ys[1];
    const lit = ramp(f, 1308, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.orange, a, {fillAlpha: 0.26, glow: 8 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '04', P.orange, a, {size: 22, textColor: P.orange, glow: 0});
    ink(g, 'Effort Allocation & Consistency', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '力度自适应与「声明–产物」一致性', x + 108, y + 78, 20, a * 0.9, P.orange, 'left');

    // Visual: Claim <-> Artifact verification bridge + Adaptive Effort meter
    tagPill(g, [x + 42, y + 132, 208, 46], 'Agent Claim', P.cyan, a, {size: 20, textColor: P.white, glow: 0});
    tagPill(g, [x + 332, y + 132, 220, 46], 'Actual Artifact', P.gold, a, {size: 20, textColor: P.gold, glow: 0});
    g.line([x + 250, y + 155, x + 330, y + 155], P.orange, 2.5, a, true, false, true);
    tagPill(g, [x + 584, y + 132, 204, 46], 'Adaptive Effort', P.orange, a * ramp(f, 1420, 28), {size: 20, textColor: P.orange, glow: 0});

    ink(g, 'Strict claim–artifact verification & proactive goal formulation', x + 36, y + 242, 21, a, P.white, 'left');
    ink(g, '需要更可靠的推理算力分配、主动目标规划与结果核验', x + 36, y + 286, 20, a * 0.88, P.gloss, 'left');
  }
}

// ── 7.11 · limitations_cua_design_science_mopd (frames=2086, stable=[988, 1773]) ──
export function limitationsCuaDesignScienceMopd(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, '§7 Candid Limitations (5–8) · 坦诚局限（下）', 'p. 65', a0, P.purple);

  const xs = [110, 985] as const;
  const ys = [126, 496] as const;
  const cw = 825, ch = 342;

  // Card 5: Desktop CUA Latency & Windows Focus Contention (f=258)
  {
    const x = xs[0], y = ys[0];
    const lit = ramp(f, 258, 34);
    const a = a0 * mix(0.42, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.blue, a, {fillAlpha: 0.26, glow: 6 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '05', P.blue, a, {size: 22, textColor: P.lightCyan, glow: 0});
    ink(g, 'Desktop CUA Overhead & Focus', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '桌面 CUA 效率开销与 Windows 焦点冲突', x + 108, y + 78, 20, a * 0.9, P.lightCyan, 'left');

    // Visual: Overlapping human & agent desktop windows competing for input focus
    g.rect([x + 48, y + 122, 200, 74], P.cyan, 1.8, a * 0.85);
    ink(g, 'Human Input', x + 148, y + 159, 19, a, P.cyan, 'center', 'source', 700);
    g.rect([x + 206, y + 140, 200, 74], P.orange, 1.8, a * 0.9, false, true);
    ink(g, 'Agent Focus', x + 306, y + 177, 19, a, P.orange, 'center', 'source', 700);
    ink(g, 'Latency vs Skilled Human', x + 448, y + 164, 21, a * 0.92, P.gold, 'left', 'anchor', 700);

    ink(g, 'Lags skilled humans on routine work; Windows focus contention', x + 36, y + 248, 21, a, P.white, 'left');
    ink(g, '日常桌面操作耗时与人机协作时的窗口焦点冲突仍待攻克', x + 36, y + 290, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 6: Organic Realism & AAA Scale in Code-Driven Design (f=726)
  {
    const x = xs[1], y = ys[0];
    const lit = ramp(f, 726, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.lightCyan, a, {fillAlpha: 0.26, glow: 6 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '06', P.lightCyan, a, {size: 22, textColor: P.lightCyan, glow: 0});
    ink(g, 'Organic Realism & AAA Scale', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '代码驱动设计面对有机体与 AAA 级局限', x + 108, y + 78, 20, a * 0.9, P.lightCyan, 'left');

    // Visual: Geometric rigid wireframe (solved) -> dashed organic wave (open challenge)
    g.rect([x + 56, y + 128, 128, 66], P.cyan, 2, a * 0.9);
    ink(g, 'Rigid CAD', x + 120, y + 161, 19, a, P.white, 'center', 'source', 700);
    g.line([x + 200, y + 161, x + 286, y + 161], P.gold, 2.2, a, true, false, true);
    const orgPts: XY[] = Array.from({length: 28}, (_, i) => {
      const u = i / 27;
      return [x + 306 + u * 210, y + 161 + 22 * Math.sin(u * 9 + f / 45)] as XY;
    });
    g.path(orgPts, P.orange, 2.4, a * 0.9, false, true);
    ink(g, 'Organic + AAA Physics', x + 536, y + 161, 20, a, P.orange, 'left', 'anchor', 700);

    ink(g, 'Struggles with organic subjects, rich physics & AAA scale', x + 36, y + 248, 21, a, P.white, 'left');
    ink(g, '复杂有机生物形态、高精度物理交互与 AAA 工业规模受限', x + 36, y + 290, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 7: Early-Stage Scientific Breadth & Depth (f=1146)
  {
    const x = xs[0], y = ys[1];
    const lit = ramp(f, 1146, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.gold, a, {fillAlpha: 0.26, glow: 6 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '07', P.gold, a, {size: 22, textColor: P.gold, glow: 0});
    ink(g, 'Early-Stage Scientific Discovery', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, '科学探索的广度与深度尚处早期', x + 108, y + 78, 20, a * 0.9, P.gold, 'left');

    // Visual: Illuminated early-stage wedge inside vast scientific frontier arc
    const cx = x + 148, cy = y + 206;
    g.path(arc(cx, cy, 74, Math.PI, 2 * Math.PI, 36), P.axis, 2, a * 0.65, false, true);
    g.path(arc(cx, cy, 74, Math.PI, Math.PI + 0.95 * lit, 24), P.gold, 5, a, false, false, 8 * lit);
    ink(g, 'Early Wedge vs Vast Scientific Frontier', x + 262, y + 168, 22, a, P.gold, 'left', 'anchor', 700);

    ink(g, 'Scientific breadth and deep discovery remain early-stage', x + 36, y + 248, 21, a, P.white, 'left');
    ink(g, '跨学科科学发现的广度与深度仍处于起步探索期', x + 36, y + 290, 20, a * 0.88, P.gloss, 'left');
  }

  // Card 8: Hero Run Scaling & MOPD Multi-Teacher Conflicts (f=1392)
  {
    const x = xs[1], y = ys[1];
    const lit = ramp(f, 1392, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.purple, a, {fillAlpha: 0.28, glow: 10 * lit, topBar: true});
    tagPill(g, [x + 26, y + 24, 62, 36], '08', P.purple, a, {size: 22, textColor: P.purple, glow: 0});
    ink(g, 'Hero Run & MOPD Teacher Conflicts', x + 108, y + 42, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, 'Hero Run 扩展与 MOPD 多师行为冲突', x + 108, y + 78, 20, a * 0.9, P.purple, 'left');

    // Visual: 28 Specialist peaks (gold dots) vs single unified M4 envelope curve
    const gx0 = x + 48, gx1 = x + 460, gyBase = y + 196;
    g.line([gx0, gyBase, gx1, gyBase], P.axis, 1.4, a * 0.7);
    const envPts: XY[] = [];
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const px = mix(gx0 + 10, gx1 - 10, u);
      const peakY = gyBase - 42 - 34 * hash(i, 7);
      const uniY = peakY + 14 + 8 * hash(i, 3);
      g.dot(px, peakY, 4.2, P.gold, a * 0.9);
      envPts.push([px, uniY]);
    }
    g.path(envPts, P.purple, 2.8, a, false, false, 6 * lit);
    ink(g, '28 Specialist Peaks', x + 486, y + 144, 20, a, P.gold, 'left', 'anchor', 700);
    ink(g, 'Unified M4 Envelope', x + 486, y + 182, 20, a, P.purple, 'left', 'anchor', 700);

    ink(g, 'Unified M4 does not yet match every specialist peak & efficiency', x + 36, y + 248, 21, a, P.white, 'left');
    ink(g, '合一模型暂未在全部 28 专长上同时追平单科峰值与词元效率', x + 36, y + 290, 20, a * 0.88, P.gloss, 'left');
  }
}

// ── 7.12 · two_part_grand_synthesis (frames=2217, holdFrames=90, stable=[1018, 1884]) ──
// EPIC TWO-PART FINALE: Part 1 Silicon-Aware Foundation x Part 2 Continuous RL -> Unexplored Compute Regime
export function twoPartGrandSynthesis(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  sceneHeader(g, 'MiniMax-M4 · Two-Part Grand Synthesis · 全栈协同双集终章', 'Part 1 + Part 2 · pp. 1, 4, 30, 65', a0, P.gold, 56);

  // Background subtle 3D perspective compute-regime floor grid (kept comfortably inside y <= 760)
  const camBg = makeCam3D({
    yaw: -0.52 + 0.05 * Math.sin(f / 200),
    pitch: 0.36,
    dist: 6.8,
    cx: 960,
    cy: 490,
    scale: 620,
  });
  drawGrid3D(g, camBg, {
    xRange: [-2.6, 2.6],
    yRange: [-1.6, 1.6],
    z: -0.4,
    stepX: 0.65,
    stepY: 0.53,
    color: P.blue,
    borderColor: P.axis,
    a: a0 * 0.16,
    borderAlpha: a0 * 0.28,
    main: false,
  });

  // ── Left Luminous Arc: Part 1 — Silicon-Aware Foundation (x=105..620) ──────
  const p1A = a0 * mix(0.45, 1, ramp(f, 138, 36));
  ink(g, 'Part 1 · Silicon-Aware Foundation', 355, 128, 24, p1A, P.cyan, 'center', 'anchor', 700);
  ink(g, '上集：硬件约束下的极限底座', 355, 160, 20, p1A * 0.88, P.gloss);

  const p1Cards = [
    {y: 196, f0: 306, title: 'MSA2 · MFlashKV', sub: 'HBM Wall · 突破显存墙', col: P.cyan},
    {y: 344, f0: 522, title: 'MagiSparse · AFD', sub: 'Heterogeneous Chips · 异构调度', col: P.blue},
    {y: 492, f0: 630, title: 'Fast MegaEngine', sub: 'Power Wall · 功耗墙极限', col: P.lightCyan},
    {y: 640, f0: 858, title: '24K → 1M Context', sub: 'Sparse Scaling · 百万上下文', col: P.gold},
  ] as const;

  p1Cards.forEach((c, idx) => {
    const cl = ramp(f, c.f0, 32);
    const ca = p1A * mix(0.35, 1, cl);
    glassPanel(g, [105, c.y, 492, 114], c.col, ca, {fillAlpha: 0.28, glow: 8 * cl, main: true});
    g.data([105, c.y, 6, 114], c.col, ca, 6 * cl);
    ink(g, c.title, 136, c.y + 40, 25, ca, P.white, 'left', 'anchor', 700);
    ink(g, c.sub, 136, c.y + 80, 20, ca * 0.92, c.col, 'left');

    const lane = bezPts([597, c.y + 57], [690, c.y + 57], [730, 446 + (idx - 1.5) * 44], [830, 446 + (idx - 1.5) * 44], 26);
    g.path(trace(lane, cl), c.col, 2.4, ca * 0.82, false, false, 8 * cl);
    stream(g, f, c.f0 + 18, lane, 95 + idx * 10, 2, c.col, ca * 0.9, 5);
  });

  // ── Right Luminous Arc: Part 2 — Continuous RL Scaling (x=1323..1815) ──────
  const p2Lit = ramp(f, 978, 36);
  const p2A = a0 * mix(0.35, 1, p2Lit);
  ink(g, 'Part 2 · Continuous RL Scaling', 1565, 128, 24, p2A, P.purple, 'center', 'anchor', 700);
  ink(g, '下集：21% 算力的持续 RL 飞轮', 1565, 160, 20, p2A * 0.88, P.gloss);

  const p2Cards = [
    {y: 196, f0: 1170, title: 'MSynth · Mill', sub: 'Verifiable Tasks · 可验证合成', col: P.purple},
    {y: 344, f0: 1326, title: '28 Specialists', sub: 'Domain RL · 28 领域专家', col: P.green},
    {y: 492, f0: 1458, title: 'Stabilized MOPD', sub: '21% RL Compute · 多师合一', col: P.gold},
    {y: 640, f0: 1704, title: 'Forge · MSA Silicon', sub: 'Diverse Clusters + 7 nm FPGA', col: P.orange},
  ] as const;

  p2Cards.forEach((c, idx) => {
    const cl = ramp(f, c.f0, 32);
    const ca = p2A * mix(0.32, 1, cl);
    glassPanel(g, [1323, c.y, 492, 114], c.col, ca, {fillAlpha: 0.28, glow: 8 * cl, main: true});
    g.data([1809, c.y, 6, 114], c.col, ca, 6 * cl);
    ink(g, c.title, 1352, c.y + 40, 25, ca, P.white, 'left', 'anchor', 700);
    ink(g, c.sub, 1352, c.y + 80, 20, ca * 0.92, c.col, 'left');

    const lane = bezPts([1323, c.y + 57], [1230, c.y + 57], [1190, 446 + (idx - 1.5) * 44], [1090, 446 + (idx - 1.5) * 44], 26);
    g.path(trace(lane, cl), c.col, 2.4, ca * 0.82, false, false, 8 * cl);
    stream(g, f, c.f0 + 18, lane, 95 + idx * 10, 2, c.col, ca * 0.9, 5);
  });

  // ── Center Hero Core: MiniMax-M4 (cx=960, cy=446) ──────────────────────────
  const coreLit = ramp(f, 1818, 48);
  const cx = 960, cy = 446;
  // Counter-rotating orbital glow rings
  const rot = cycle(f, 320) * 2 * Math.PI;
  g.path(arc(cx, cy, 148, rot, rot + 1.45, 32), P.cyan, 2.2, a0 * 0.65, false, false, 10);
  g.path(arc(cx, cy, 148, rot + Math.PI, rot + Math.PI + 1.45, 32), P.purple, 2.2, a0 * 0.65, false, false, 10);
  g.path(arc(cx, cy, 166, -rot * 0.7, -rot * 0.7 + 1.1, 28), P.gold, 2.4, a0 * mix(0.35, 0.9, coreLit), false, false, 12 * coreLit);

  // Main golden dial core
  const dialT = mix(0.28, 1, lin(f, 0, 2000));
  dial(g, cx, cy, 122, dialT, P.gold, a0, mix(0.55, 1, coreLit), 1.0);
  ink(g, 'MiniMax-M4', cx, cy - 30, 34, a0, P.gold, 'center', 'anchor', 700);
  ink(g, '2.74T · 66B · 1M', cx, cy + 16, 22, a0, P.lightCyan, 'center', 'number', 700);
  ink(g, 'Open Intelligence', cx, cy + 54, 20, a0 * 0.9, P.white);

  // ── Ascending Golden Trajectory into Unexplored Compute Regime (y=120..780) ─
  const regLit = ramp(f, 1944, 60);
  const trajPts = bezPts([680, 742], [810, 620], [1070, 320], [1264, 152], 40);
  const drawnTraj = trace(trajPts, mix(0.12, 1, regLit));
  if (drawnTraj.length >= 2) {
    g.path(drawnTraj, P.gold, 4.2, a0 * mix(0.25, 1, regLit), false, false, 16 * regLit);
    const tip = drawnTraj[drawnTraj.length - 1];
    const prev = drawnTraj[drawnTraj.length - 2];
    arrowHead(g, tip, tip[0] - prev[0], tip[1] - prev[1], P.gold, a0 * regLit, 14);
    g.dot(tip[0], tip[1], 8, P.gold, a0 * regLit, false, 16 * regLit);
    g.dot(tip[0], tip[1], 3.5, P.white, a0 * regLit);
  }
  // Subtle starfield constellation near the Unexplored Compute Regime upper center-right
  for (let i = 0; i < 14; i++) {
    const sx = mix(710, 1230, hash(i, 11));
    const sy = mix(118, 240, hash(i, 23));
    const tw = 0.5 + 0.5 * Math.sin(f / 22 + i * 1.7);
    g.dot(sx, sy, mix(1.8, 3.6, tw), i % 3 === 0 ? P.gold : P.lightCyan, a0 * regLit * mix(0.35, 0.9, tw));
  }
  tagPill(g, [752, 194, 416, 46], 'Unexplored Compute Regime', P.gold, a0 * regLit, {
    size: 22, textColor: P.gold, glow: 12 * regLit,
  });

  // ── Bottom Closing Inscription (strictly y <= 848) ─────────────────────────
  g.line([105, 796, 1815, 796], P.axis, 1.2, a0 * 0.45);
  g.line([105, 796, mix(105, 1815, lin(f, 0, b.row.frames)), 796], P.gold, 2.4, a0 * 0.9, false, false, false, 8);
  ink(
    g,
    'End-to-End Co-Design · 硬件约束下的全栈协同，迈向未探索算力前沿',
    960,
    834,
    24,
    a0 * mix(0.55, 1, coreLit),
    P.gold,
    'center',
    'anchor',
    700,
  );
}
