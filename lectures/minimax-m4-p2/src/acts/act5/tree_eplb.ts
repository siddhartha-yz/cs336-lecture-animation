// Act 5.1–5.3: Fig 25a Tree-MSA Prefix Sharing, Fig 25b Main-Path-First Packing, Fig 26 Rollout-Driven EPLB.
import {
  Clock,
  Stage,
  P,
  bezPts,
  check,
  clamp,
  col,
  dimTo,
  down,
  glassBox,
  glassMorph,
  hPath,
  header,
  ink,
  intervals,
  metricTile,
  mix,
  pill,
  ramp,
  span,
  stream,
  tex,
  type XY,
} from './kit';

// ── 5.1 · Fig 25a Tree-MSA Prefix Sharing ───────────────────────────────────
export function treeMsaPrefixSharing(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const branchA = ramp(f, 440, 34);
  const compA = ramp(f, 610, 30);
  const rewA = ramp(f, 708, 30);
  const subA = ramp(f, 808, 30);
  const shareA = ramp(f, 1020, 34);
  const wasteA = ramp(f, 1090, 36);
  const mergeA = ramp(f, 1540, 38);
  const kvA = ramp(f, 1820, 34);
  const treeA = ramp(f, 1960, 34);
  const maskA = ramp(f, 2080, 34);
  const eqA = ramp(f, 2200, 30);
  const eqWrite = ramp(f, 2200, 46);

  const upperDim = dimTo(1 - mergeA * 0.56, 0.44);
  const ledgerFade = wasteA * down(f, 1555, 40);

  header(g, 'Fig 25a · Tree-MSA Prefix Sharing', '沿 MSA2 KV 块边界折叠共享前缀', skel);

  // ── Upper Panel: Flattened Multi-Turn Trajectories (y = 118..410) ──────────
  glassBox(g, [140, 118, 1640, 290], P.axis, skel * upperDim * 0.85, {fillA: 0.14, st: 1.4});
  ink(g, 'Flattened Agentic Sequences · 扁平展开序列', 168, 148, 24, skel * upperDim, P.white, 'left', 'anchor', 700);
  ink(g, '3× Redundant Prefix FLOPs · 重复前向计算浪费', 1350, 148, 22, wasteA * upperDim, P.coral, 'right', 'anchor', 700);

  const rows: readonly [string, string, string, number][] = [
    ['Seq 1', 'Main Turn', P.cyan, skel],
    ['Seq 2', 'Compaction', P.green, compA],
    ['Seq 3', 'Rewrite', P.purple, rewA],
    ['Seq 4', 'Sub-Agent', P.gold, subA],
  ];

  // Shared KV blocks B0..B2 (repeated 4x!) + unique suffix T1..T4
  const blockX = 278;
  const blockW = 200;
  const blockH = 44;
  const rowGap = 58;
  rows.forEach(([tag, kind, tailCol, rA], i) => {
    const a = Math.max(skel * 0.35, rA) * upperDim;
    const ry = 176 + i * rowGap;
    ink(g, tag, 168, ry + blockH / 2, 22, a, P.gloss, 'left', 'number', 700);

    // 3 identical shared prefix KV-blocks (morphing blue -> coral on redundant rows 1..3)
    for (let k = 0; k < 3; k++) {
      const bx = blockX + k * (blockW + 10);
      const isDup = i > 0;
      if (isDup) {
        glassMorph(g, [bx, ry, blockW, blockH], P.blue, P.coral, wasteA, a, {
          fillA: 0.4,
          glow0: 2,
          glow1: 8,
          st: 1.5,
        });
      } else {
        glassBox(g, [bx, ry, blockW, blockH], P.cyan, a, {fillA: 0.4, glow: shareA * 6, st: 1.6});
      }
      ink(g, `KV Block ${k + 1}`, bx + blockW / 2, ry + blockH / 2, 20, a, P.white, 'center', 'number', 700);
    }

    // Unique tail block
    const tx = blockX + 3 * (blockW + 10) + 12;
    const tw = 220 + (i === 0 ? 110 : i === 2 ? 40 : 0);
    glassBox(g, [tx, ry, tw, blockH], tailCol, a, {fillA: 0.42, glow: branchA * 5, st: 1.6});
    ink(g, kind, tx + tw / 2, ry + blockH / 2, 20, a, P.white, 'center', 'anchor', 700);
  });

  // Dashed highlight box wrapping the 3x duplicated prefix rows (rows 1..3)
  if (wasteA * upperDim > 0.01) {
    g.rect([blockX - 8, 176 + rowGap - 6, 3 * (blockW + 10) + 6, 3 * rowGap - 2], P.coral, 2.2, wasteA * upperDim, false, true, 10);
  }

  // Right-side branch causes legend inside upper panel (x = 1415..1755)
  const causes: readonly [string, string, string, number][] = [
    ['Context Compaction', '上下文压缩分叉', P.green, compA],
    ['History Rewrites', '历史重写分叉', P.purple, rewA],
    ['Sub-Agent Calls', '子代理并发调用', P.gold, subA],
  ];
  causes.forEach(([en, zh, c, ca], i) => {
    const cy = 180 + i * 72;
    pill(g, [1418, cy, 336, 58], c, en, ca * upperDim, {sub: zh, size: 20, subSize: 20, fillA: 0.34});
  });

  // ── Phase 1 Lower Zone (before merge): Redundant Compute Breakdown Ledger ──
  if (ledgerFade > 0.005) {
    glassBox(g, [140, 468, 1640, 366], P.coral, ledgerFade * 0.85, {fillA: 0.16, st: 1.6});
    ink(g, 'Naive Flattening Cost · 扁平化重复前向开销', 176, 506, 26, ledgerFade, P.coral, 'left', 'anchor', 700);
    ink(g, '12 Shared KV Blocks Computed Instead of 3', 1744, 506, 22, ledgerFade, P.gloss, 'right', 'number');

    // Segmented bar showing 9 wasted duplicate blocks vs 3 needed + 4 unique tails
    ink(g, 'Flattened Forward Tokens', 176, 578, 22, ledgerFade, P.white, 'left', 'anchor', 700);
    intervals(g, [176, 604, 1568, 56], 16, ledgerFade, {
      c1: P.blue,
      c2: P.cyan,
      hi1: P.coral,
      hi2: P.orange,
      base: 0.42,
      lit: idx => (idx >= 3 && idx < 12 ? 0.92 : 0),
      glow: 10,
    });
    ink(g, '3 Useful Prefix', 322, 686, 20, ledgerFade, P.cyan, 'center', 'number', 700);
    ink(g, '9 Redundant Prefix Copies (Wasted FLOPs · 冗余前向)', 910, 686, 22, ledgerFade, P.coral, 'center', 'anchor', 700);
    ink(g, '4 Unique Tails', 1548, 686, 20, ledgerFade, P.green, 'center', 'number', 700);

    // Subtle preview callout at bottom
    pill(g, [480, 738, 960, 68], P.gold, 'Solution: Merge Shared Prefixes Into a Prefix Tree', ledgerFade * 0.92, {
      sub: '破局思路：沿 KV 块边界将共享前缀折叠为前缀树',
      size: 22,
      subSize: 20,
      fillA: 0.3,
    });
  }

  // ── Glowing S-Ribbon funneling Upper Prefix into Tree-MSA Trunk ────────────
  if (mergeA > 0.01) {
    g.zoomRibbon([blockX, blockX + 3 * (blockW + 10) - 10, 408], [176, 650, 474], P.cyan, {
      fill2: P.blue,
      line: P.cyan,
      st: 1.6,
      a: mergeA * 0.72,
      fillAlpha: 0.16,
      t: mergeA,
    });
  }

  // ── Phase 2 Lower-Left: Tree-MSA Compact Prefix Tree (x = 140..1155, y = 474..838) ──
  if (mergeA > 0.005) {
    glassBox(g, [140, 474, 1015, 364], P.cyan, mergeA, {fillA: 0.18, glow: 6 * treeA, st: 1.8});
    ink(g, 'Tree-MSA Compact Prefix Tree · 前缀树折叠', 168, 508, 25, mergeA, P.cyan, 'left', 'anchor', 700);
    ink(g, 'Aligned to MSA2 KV-Block Boundaries', 1128, 508, 20, kvA, P.lightCyan, 'right');

    // Shared root trunk KV blocks (computed ONCE!)
    const trunkY = 636;
    const tW = 136;
    const tH = 54;
    for (let k = 0; k < 3; k++) {
      const tx = 176 + k * (tW + 18);
      glassBox(g, [tx, trunkY, tW, tH], P.cyan, mergeA, {fillA: 0.44, glow: 10 * kvA, st: 1.8});
      ink(g, `KV ${k + 1}`, tx + tW / 2, trunkY + tH / 2, 22, mergeA, P.white, 'center', 'number', 700);
      // KV-block boundary tick markers
      if (kvA > 0.01) {
        g.line([tx + tW + 9, 558, tx + tW + 9, 774], P.lightCyan, 1.5, kvA * 0.65, false, false, true);
      }
    }
    ink(g, 'Computed Once · 仅计算一次', 398, 738, 21, mergeA, P.green, 'center', 'anchor', 700);
    ink(g, 'MSA2 KV Block Cuts', 398, 772, 20, kvA, P.lightCyan, 'center');

    // 4 smooth cubic bezier branches forking off trunk end (x = 620, y = 663)
    const forkX = 626;
    const forkY = trunkY + tH / 2;
    const leaves: readonly [string, string, number][] = [
      ['T1 · Main Turn', P.cyan, 558],
      ['T2 · Compaction', P.green, 628],
      ['T3 · Rewrite', P.purple, 698],
      ['T4 · Sub-Agent', P.gold, 768],
    ];
    leaves.forEach(([lbl, c, ly], i) => {
      const p0: XY = [forkX, forkY];
      const p1: XY = [820, ly + 22];
      const path = hPath(p0, p1, 24);
      g.path(path, c, 2.8, mergeA * 0.9, true, false, 6 * treeA);
      stream(g, f, 1600 + i * 18, path, 68, 2, c, treeA, 5.5);
      pill(g, [826, ly, 298, 46], c, lbl, mergeA, {size: 20, fillA: 0.4, glow: 5 * treeA});
    });
  }

  // ── Phase 2 Lower-Right: Tree Attention Mask + Exact Equivalence (x = 1185..1780) ──
  if (maskA > 0.005) {
    glassBox(g, [1185, 474, 595, 364], P.green, maskA, {fillA: 0.16, glow: 6 * eqA, st: 1.8});
    ink(g, 'Tree Attention Mask · 树形掩码', 1212, 508, 24, maskA, P.white, 'left', 'anchor', 700);

    // 7x7 block-causal tree mask (cols 0..2 = shared trunk; 3..6 = 4 independent branches)
    const mx = 1220;
    const my = 544;
    const cell = 33;
    const bCols = [P.cyan, P.cyan, P.cyan, P.cyan, P.green, P.purple, P.gold];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const allow = c <= r && (c < 3 || r === c);
        const cx = mx + c * (cell + 3);
        const cy = my + r * (cell + 3);
        if (allow) {
          const colCell = c < 3 ? P.cyan : bCols[r];
          g.data([cx, cy, cell, cell], colCell, maskA * (c < 3 ? 0.78 : 0.92), c === r ? 4 * eqA : 0);
        } else {
          g.rect([cx, cy, cell, cell], P.axis, 1, maskA * 0.32);
        }
      }
    }
    ink(g, 'Trunk KV', mx + 52, my + 7 * (cell + 3) + 14, 18, maskA, P.cyan, 'center', 'source');
    ink(g, 'Branches', mx + 184, my + 7 * (cell + 3) + 14, 18, maskA, P.gold, 'center', 'source');

    // Exact Loss & Gradient Equivalence LaTeX (write finishes at f=2246, after stable=2122)
    const eqX = 1626;
    ink(g, 'Exact Equivalence', eqX, 558, 22, eqA, P.green, 'center', 'anchor', 700);
    ink(g, '精确损失与梯度等价', eqX, 592, 20, eqA, P.gloss);
    tex(
      g,
      `${col(P.cyan, '\\mathcal{L}_{\\text{tree}}')} = ${col(P.white, '\\mathcal{L}_{\\text{flat}}')}`,
      eqX,
      656,
      30,
      {a: eqA, write: eqWrite, glow: 6 * eqWrite},
    );
    tex(
      g,
      `${col(P.green, '\\nabla_{\\theta}\\mathcal{L}_{\\text{tree}}')} = ${col(P.white, '\\nabla_{\\theta}\\mathcal{L}_{\\text{flat}}')}`,
      eqX,
      726,
      28,
      {a: eqA, write: eqWrite, glow: 6 * eqWrite},
    );
    check(g, eqX - 96, 788, 16, P.green, eqA);
    ink(g, 'Zero Approximation', eqX + 12, 788, 20, eqA, P.green, 'center', 'anchor', 700);
  }
}

// ── 5.2 · Fig 25b Main-Path-First Packing ───────────────────────────────────
export function mainPathFirstPacking(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const capWrite = ramp(f, 210, 42);
  const naiveA = ramp(f, 510, 34);
  const dupA = ramp(f, 840, 36);
  const mpfA = ramp(f, 1180, 38);
  const trunkFly = span(f, 1300, 1460);
  const sibFly = span(f, 1480, 1640);
  const idxA = ramp(f, 1810, 32);
  const cpA = ramp(f, 1910, 32);
  const zeroA = ramp(f, 2120, 32);

  const naiveDim = dimTo(1 - mpfA * 0.44, 0.56);

  header(g, 'Fig 25b · Main-Path-First Packing', '主路径优先打包消除深前缀复制', skel);

  // ── Left Reference Prefix Tree (x = 135..445, y = 128..708) ────────────────
  glassBox(g, [135, 128, 310, 580], P.cyan, skel * 0.9, {fillA: 0.16, st: 1.6});
  ink(g, 'Variable Prefix Tree', 290, 164, 24, skel, P.white, 'center', 'anchor', 700);
  ink(g, '变长前缀树结构', 290, 196, 20, skel, P.gloss);

  // Root-to-leaf vertical glowing trunk + 3 shorter sibling branches
  const nodes: readonly [string, number, number, string][] = [
    ['R0', 228, 262, P.cyan],
    ['R1', 228, 364, P.cyan],
    ['R2', 228, 466, P.cyan],
    ['Main Leaf', 228, 578, P.lightCyan],
    ['S1', 368, 364, P.green],
    ['S2', 368, 466, P.gold],
    ['S3', 368, 578, P.purple],
  ];
  const edges: readonly [number, number, string][] = [
    [0, 1, P.cyan],
    [1, 2, P.cyan],
    [2, 3, P.cyan],
    [0, 4, P.green],
    [1, 5, P.gold],
    [1, 6, P.purple],
  ];
  edges.forEach(([u, v, c]) => {
    const p0: XY = [nodes[u][1], nodes[u][2] + 22];
    const p1: XY = [nodes[v][1], nodes[v][2] - 22];
    const path = bezPts(p0, [p0[0], (p0[1] + p1[1]) / 2], [p1[0], (p0[1] + p1[1]) / 2], p1, 20);
    g.path(path, c, u < 3 && v < 4 ? 3.5 : 2.2, skel * 0.9, true, false, u < 3 && v < 4 ? 8 * mpfA : 0);
  });
  nodes.forEach(([lbl, nx, ny, c], i) => {
    const bw = i === 3 ? 132 : 84;
    pill(g, [nx - bw / 2, ny - 22, bw, 44], c, lbl, skel, {
      size: 20,
      fillA: 0.42,
      glow: i < 4 ? 8 * mpfA : 0,
    });
  });

  ink(g, 'Longest Trunk · 最长主干', 290, 650, 20, skel, P.cyan, 'center', 'anchor', 700);
  tex(g, `\\text{Row Capacity } ${col(P.gold, 'M')}`, 290, 684, 24, {
    a: ramp(f, 195, 25),
    write: capWrite,
  });

  // ── Right Packing Panels (x = 485..1780) ───────────────────────────────────
  const RX = 485;
  const RW = 1295;
  const SLOT_X = 605;
  const SLOT_W = 1110; // represents fixed row capacity M

  const drawTile = (x: number, y: number, w: number, h: number, c: string, lbl: string, a: number, glow = 0, dashed = false) => {
    if (a <= 0.004) return;
    glassBox(g, [x, y, w, h], c, a, {fillA: 0.42, glow, st: 1.6, dashed});
    ink(g, lbl, x + w / 2, y + h / 2, 20, a, P.white, 'center', 'number', 700);
  };

  // Upper-Right: Naive Insertion-Order Packing (y = 128..398)
  const na = Math.max(skel * 0.45, naiveA) * naiveDim;
  glassBox(g, [RX, 128, RW, 270], P.coral, na, {fillA: 0.14, st: 1.7});
  ink(g, 'Naive Insertion-Order Packing · 按插入顺序直接打包', RX + 28, 162, 24, na, P.coral, 'left', 'anchor', 700);
  ink(g, 'Duplicated Deep Prefixes · 深前缀跨行重复拷贝', RX + RW - 28, 162, 21, dupA * naiveDim, P.coral, 'right', 'anchor', 700);

  // Capacity M dashed vertical wall
  g.line([SLOT_X + SLOT_W, 192, SLOT_X + SLOT_W, 382], P.gold, 2, na * 0.85, false, false, true);
  ink(g, 'Cap M', SLOT_X + SLOT_W - 6, 188, 20, na, P.gold, 'right', 'number');

  // Row 1 Naive: [R0][R1][S1] + [R0_dup][R1_dup][S2]
  const r1y = 208;
  const r2y = 296;
  const th = 56;
  ink(g, 'Row 1', RX + 28, r1y + th / 2, 22, na, P.gloss, 'left', 'number', 700);
  ink(g, 'Row 2', RX + 28, r2y + th / 2, 22, na, P.gloss, 'left', 'number', 700);
  g.rect([SLOT_X, r1y, SLOT_W, th], P.axis, 1.2, na * 0.55);
  g.rect([SLOT_X, r2y, SLOT_W, th], P.axis, 1.2, na * 0.55);

  const u = 132;
  drawTile(SLOT_X + 4, r1y + 4, u, th - 8, P.blue, 'R0', na);
  drawTile(SLOT_X + u + 10, r1y + 4, u, th - 8, P.blue, 'R1', na);
  drawTile(SLOT_X + 2 * u + 16, r1y + 4, 150, th - 8, P.green, 'S1', na);
  // Duplicated prefix in Row 1!
  drawTile(SLOT_X + 2 * u + 178, r1y + 4, u, th - 8, P.coral, 'R0 (Dup)', dupA * naiveDim, 6, true);
  drawTile(SLOT_X + 3 * u + 184, r1y + 4, u, th - 8, P.coral, 'R1 (Dup)', dupA * naiveDim, 6, true);
  drawTile(SLOT_X + 4 * u + 190, r1y + 4, 150, th - 8, P.gold, 'S2', dupA * naiveDim);

  // Row 2 Naive: [R0_dup][R1_dup][R2][Main Leaf] + [R0_dup][S3]
  drawTile(SLOT_X + 4, r2y + 4, u, th - 8, P.coral, 'R0 (Dup)', dupA * naiveDim, 8, true);
  drawTile(SLOT_X + u + 10, r2y + 4, u, th - 8, P.coral, 'R1 (Dup)', dupA * naiveDim, 8, true);
  drawTile(SLOT_X + 2 * u + 16, r2y + 4, u, th - 8, P.cyan, 'R2', na);
  drawTile(SLOT_X + 3 * u + 22, r2y + 4, 210, th - 8, P.lightCyan, 'Main Leaf', na);
  drawTile(SLOT_X + 3 * u + 244, r2y + 4, u, th - 8, P.coral, 'R0 (Dup)', dupA * naiveDim, 8, true);
  drawTile(SLOT_X + 4 * u + 250, r2y + 4, 156, th - 8, P.purple, 'S3', na);

  // Lower-Right: Main-Path-First Packing (y = 434..708)
  const ma = Math.max(skel * 0.25, mpfA);
  glassBox(g, [RX, 434, RW, 274], P.green, ma, {fillA: 0.16, glow: 8 * mpfA, st: 1.9});
  ink(g, 'Main-Path-First Packing · 主路径优先打包', RX + 28, 468, 24, ma, P.green, 'left', 'anchor', 700);
  ink(g, '0× Cross-Row Prefix Duplication · 零深前缀复制', RX + RW - 28, 468, 21, sibFly, P.green, 'right', 'anchor', 700);

  g.line([SLOT_X + SLOT_W, 498, SLOT_X + SLOT_W, 690], P.gold, 2, ma * 0.85, false, false, true);
  ink(g, 'Cap M', SLOT_X + SLOT_W - 6, 494, 20, ma, P.gold, 'right', 'number');

  const m1y = 516;
  const m2y = 604;
  ink(g, 'Row 1', RX + 28, m1y + th / 2, 22, ma, P.white, 'left', 'number', 700);
  ink(g, 'Row 2', RX + 28, m2y + th / 2, 22, ma, P.white, 'left', 'number', 700);
  g.rect([SLOT_X, m1y, SLOT_W, th], P.axis, 1.2, ma * 0.55);
  g.rect([SLOT_X, m2y, SLOT_W, th], P.axis, 1.2, ma * 0.55);

  // Row 1 Main-Path-First: intact longest trunk [R0][R1][R2][Main] slides in first, then siblings [S1][S2] tuck cleanly!
  const flyX = (targetX: number, p: number) => mix(targetX - 80, targetX, p);
  const tA = mpfA * clamp(trunkFly * 1.4 + 0.15);
  drawTile(flyX(SLOT_X + 4, trunkFly), m1y + 4, u, th - 8, P.cyan, 'R0', tA, 6);
  drawTile(flyX(SLOT_X + u + 10, trunkFly), m1y + 4, u, th - 8, P.cyan, 'R1', tA, 6);
  drawTile(flyX(SLOT_X + 2 * u + 16, trunkFly), m1y + 4, u, th - 8, P.cyan, 'R2', tA, 6);
  drawTile(flyX(SLOT_X + 3 * u + 22, trunkFly), m1y + 4, 210, th - 8, P.lightCyan, 'Main Leaf', tA, 8);

  const sA = mpfA * sibFly;
  drawTile(flyX(SLOT_X + 3 * u + 244, sibFly), m1y + 4, 150, th - 8, P.green, 'S1 (Tucked)', sA, 6);
  drawTile(flyX(SLOT_X + 3 * u + 400, sibFly), m1y + 4, 150, th - 8, P.gold, 'S2 (Tucked)', sA, 6);
  drawTile(flyX(SLOT_X + 3 * u + 556, sibFly), m1y + 4, 146, th - 8, P.purple, 'S3 (Tucked)', sA, 6);

  // Row 2 Main-Path-First: next independent tree packed cleanly with zero overlap!
  drawTile(SLOT_X + 4, m2y + 4, 480, th - 8, P.blue, 'Next Tree Main Trunk · 下一条独立前缀树主干', sA * 0.92);
  drawTile(SLOT_X + 492, m2y + 4, 290, th - 8, P.green, 'Sibling Branches', sA * 0.92);
  drawTile(SLOT_X + 790, m2y + 4, 314, th - 8, P.lightCyan, 'High Row Utilization', sA * 0.92, 6);

  // ── Bottom Companion Cards (y = 738..842) ──────────────────────────────────
  pill(g, [135, 740, 525, 96], P.lightCyan, 'Tree-Aware MSA2 Indexer', idxA, {
    sub: '树感知索引器 · 复用共享前缀块索引',
    size: 23,
    subSize: 20,
    glow: 6 * idxA,
  });
  pill(g, [685, 740, 560, 96], P.green, 'Scan-Workload-Balanced CP', cpA, {
    sub: '按扫描工作量均衡切分上下文并行',
    size: 23,
    subSize: 20,
    glow: 6 * cpA,
  });
  pill(g, [1270, 740, 510, 96], P.gold, 'Zero Mathematical Approximation', zeroA, {
    sub: '数学精确等价 · 训练吞吐跃升',
    size: 23,
    subSize: 20,
    glow: 8 * zeroA,
  });
}

// ── 5.3 · Fig 26 Rollout-Driven 3-Stage EPLB ────────────────────────────────
export function rolloutDrivenEplb(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const heatA = ramp(f, 300, 34);
  const n1Write = ramp(f, 456, 44);
  const s1A = ramp(f, 650, 34);
  const shufFlow = span(f, 740, 920);
  const s2A = ramp(f, 940, 34);
  const dupFlow = span(f, 1060, 1280);
  const s3A = ramp(f, 1390, 34);
  const nWrite = ramp(f, 1410, 44);
  const flatT = span(f, 1440, 1620);
  const m1A = ramp(f, 1690, 32);
  const m2A = ramp(f, 1835, 32);
  const m3A = ramp(f, 1990, 32);

  header(g, 'Fig 26 · Rollout-Driven EPLB', '采样路由统计驱动三级专家均衡', skel);

  // ── Top Source Strip: Exact Per-Token MoE Routing Heatmap (y = 114..236) ───
  glassBox(g, [140, 114, 1640, 122], P.lightCyan, skel, {fillA: 0.16, glow: 4 * heatA, st: 1.7});
  ink(g, 'Exact Per-Token MoE Routing Stats', 172, 148, 24, skel, P.white, 'left', 'anchor', 700);
  tex(g, `\\text{Rollout Iter } ${col(P.gold, 'n - 1')}`, 172, 196, 26, {
    a: ramp(f, 430, 26),
    write: n1Write,
    align: 'left',
  });

  // 16-expert heatmap bar with 3 glowing hot-spot experts (indices 3, 9, 13)
  const hotSet = new Set([3, 9, 13]);
  intervals(g, [615, 138, 1130, 48], 16, Math.max(skel * 0.45, heatA), {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.coral,
    hi2: P.orange,
    base: 0.34,
    lit: i => (hotSet.has(i) ? heatA * 0.96 : 0),
    glow: 12,
  });
  ink(g, '16 MoE Expert Loads · Red = Skewed Hot Experts (热点专家过载)', 1180, 212, 20, Math.max(skel * 0.5, heatA), P.gloss);

  // ── 3 Coordinated Stage Cards (y = 286..654) ───────────────────────────────
  const CW = 524;
  const CH = 368;
  const CY = 286;
  const CX = [140, 698, 1256] as const;

  // Connecting feed arrows from top routing strip into all 3 cards
  CX.forEach((cx, i) => {
    const a = i === 0 ? s1A : i === 1 ? s2A : s3A;
    const c = i === 0 ? P.cyan : i === 1 ? P.gold : P.green;
    const p = bezPts([cx + CW / 2, 236], [cx + CW / 2, 260], [cx + CW / 2, 262], [cx + CW / 2, CY - 4], 16);
    g.path(p, c, 2.6, Math.max(skel * 0.25, a), true, false, 6 * a);
    stream(g, f, 660 + i * 320, p, 42, 1, c, a, 5.5);
  });

  // Card (1): Mini-Batch Cross-Node Expert Shuffle
  const a1 = Math.max(skel * 0.3, s1A);
  glassBox(g, [CX[0], CY, CW, CH], P.cyan, a1, {fillA: 0.18, glow: 6 * s1A, st: 1.8});
  ink(g, '(1) Cross-Node Expert Shuffle', CX[0] + CW / 2, CY + 36, 24, a1, P.cyan, 'center', 'anchor', 700);
  ink(g, '小批次跨节点专家重排', CX[0] + CW / 2, CY + 68, 20, a1, P.gloss);

  // Node A & Node B with paired [W + Opt] migration arc
  glassBox(g, [CX[0] + 28, CY + 104, 196, 174], P.blue, a1, {fillA: 0.26, st: 1.5});
  ink(g, 'Node A', CX[0] + 126, CY + 128, 20, a1, P.lightCyan, 'center', 'number', 700);
  glassBox(g, [CX[0] + 300, CY + 104, 196, 174], P.blue, a1, {fillA: 0.26, st: 1.5});
  ink(g, 'Node B', CX[0] + 398, CY + 128, 20, a1, P.lightCyan, 'center', 'number', 700);

  // Migrating paired block (Weights + Optimizer States)
  const mx = mix(CX[0] + 54, CX[0] + 326, shufFlow);
  const my = CY + 178 - Math.sin(Math.PI * shufFlow) * 34;
  pill(g, [mx, my, 144, 64], P.cyan, 'W + Opt', a1, {sub: '权重与优化器', size: 20, subSize: 20, glow: 8 * s1A});
  const arc1 = bezPts([CX[0] + 126, CY + 168], [CX[0] + 262, CY + 114], [CX[0] + 262, CY + 114], [CX[0] + 398, CY + 168], 24);
  g.path(arc1, P.cyan, 2.4, s1A * 0.85, false, true, 5 * s1A);
  pill(g, [CX[0] + 28, CY + 298, CW - 56, 48], P.lightCyan, 'Weights + Optimizer States Together', s1A, {size: 20, fillA: 0.28});

  // Card (2): Per-Layer Intra-Node Expert Duplication
  const a2 = Math.max(skel * 0.28, s2A);
  glassBox(g, [CX[1], CY, CW, CH], P.gold, a2, {fillA: 0.18, glow: 6 * s2A, st: 1.8});
  ink(g, '(2) Intra-Node Duplication', CX[1] + CW / 2, CY + 36, 24, a2, P.gold, 'center', 'anchor', 700);
  ink(g, '逐层节点内临时缓冲复制', CX[1] + CW / 2, CY + 68, 20, a2, P.gloss);

  // 4 intra-node GPUs + shared Reused Temp Buffer below
  for (let k = 0; k < 4; k++) {
    const gx = CX[1] + 30 + k * 120;
    const isHot = k === 0;
    const isDupTarget = k === 2 || k === 3;
    const colG = isHot ? P.coral : isDupTarget ? P.gold : P.blue;
    glassBox(g, [gx, CY + 106, 102, 92], colG, a2, {fillA: 0.34, glow: isHot || isDupTarget ? 6 * dupFlow : 0, st: 1.5});
    ink(g, `GPU ${k}`, gx + 51, CY + 132, 20, a2, P.white, 'center', 'number', 700);
    ink(g, isHot ? 'Hot E' : isDupTarget ? 'E Copy' : 'Norm', gx + 51, CY + 170, 20, a2, isHot ? P.coral : isDupTarget ? P.gold : P.gloss, 'center', 'anchor', 700);
  }
  // Reused temporary buffer bar
  pill(g, [CX[1] + 30, CY + 216, CW - 60, 62], P.gold, 'Reused Per-Layer Temp Buffer', s2A, {
    sub: '逐层复用临时缓冲区 · 用完即释',
    size: 20,
    subSize: 20,
    glow: 8 * dupFlow,
  });
  pill(g, [CX[1] + 28, CY + 298, CW - 56, 48], P.green, '0 Resident Param / Opt Memory', s2A, {size: 20, fillA: 0.32});

  // Card (3): Static Resident Replica Placement (Iter n Rollout)
  const a3 = Math.max(skel * 0.25, s3A);
  glassBox(g, [CX[2], CY, CW, CH], P.green, a3, {fillA: 0.18, glow: 6 * s3A, st: 1.8});
  ink(g, '(3) Static Resident Placement', CX[2] + CW / 2, CY + 36, 24, a3, P.green, 'center', 'anchor', 700);
  tex(g, `\\text{Iter } ${col(P.green, 'n')} \\text{ Rollout Replicas}`, CX[2] + CW / 2, CY + 70, 22, {
    a: s3A,
    write: nWrite,
  });

  // Animated load bars flattening from skewed [1.0, 0.35, 0.88, 0.32] -> uniform [0.64, 0.64, 0.64, 0.64]
  const rawLoads = [1.0, 0.36, 0.9, 0.34];
  const baseY = CY + 266;
  const maxH = 142;
  g.line([CX[2] + 34, baseY, CX[2] + CW - 34, baseY], P.white, 1.8, a3 * 0.8);
  g.line([CX[2] + 34, baseY - 0.65 * maxH, CX[2] + CW - 34, baseY - 0.65 * maxH], P.green, 1.5, a3 * 0.75, false, false, true);
  rawLoads.forEach((lv, k) => {
    const cur = mix(lv, 0.65, flatT);
    const bh = cur * maxH;
    const bx = CX[2] + 54 + k * 112;
    const by = baseY - bh;
    glassMorph(g, [bx, by, 76, bh], P.coral, P.green, flatT, a3, {fillA: 0.44, glow0: 4, glow1: 8, st: 1.6});
    ink(g, `R${k}`, bx + 38, baseY + 18, 20, a3, P.gloss, 'center', 'number');
  });
  pill(g, [CX[2] + 28, CY + 298, CW - 56, 48], P.green, 'Balanced Static Replicas · 均衡常驻', s3A, {size: 20, fillA: 0.32});

  // ── Bottom 3 Glowing Measured Gain Tiles (y = 696..844) ────────────────────
  metricTile(g, [140, 696, 524, 148], '~15%', 'Training Efficiency', '训练端整体效率提升', P.cyan, m1A, 10);
  metricTile(g, [698, 696, 524, 148], '+18%', 'Rollout Decode Throughput', '采样解码吞吐跃升', P.green, m2A, 12);
  metricTile(g, [1256, 696, 524, 148], '+6%', 'Rollout Prefill (Small-EP)', '小专家并行预填充增益', P.lightCyan, m3A, 10);
}
