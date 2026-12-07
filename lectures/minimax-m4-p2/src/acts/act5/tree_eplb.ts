// Act 5 · Scenes 1–3: Tree-MSA Prefix Sharing (Fig 25a), Main-Path-First Packing (Fig 25b), Rollout-Driven EPLB (Fig 26).
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients, crisp borders, restrained focal hero dot glow (glow=0 on rect/text).
import {
  Clock,
  P,
  Stage,
  bezPts,
  cite,
  clamp,
  col,
  dimTo,
  down,
  ease,
  hBrace,
  hGrid,
  hPath,
  ink,
  matteMorph,
  matteRect,
  matteStream,
  mix,
  mono,
  ramp,
  span,
  spotWin,
  surroundRect,
  tex,
  type Ink,
  type XY,
} from './kit';

// ── Scene 1: Tree-MSA Prefix Sharing (Fig 25a, 2559f, stableFrames: [1203, 2175]) ──
export function treeMsaPrefixSharing(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Timeline phases bound to Cloud STT word frames:
  // 1152 "prefixes", 1224 "Flattening", 1644 "Tree-MSA", 1878 "MSA2 KV-block", 2142 "tree attention", 2310 "exact loss & gradient"
  const dupHi = spotWin(f, 1060, 1155, 1610, 1710);
  const mergeT = span(f, 1650, 1965);
  const maskA = span(f, 1930, 2065);
  const eqWrite = span(f, 2040, 2125); // completes before stableFrames[1] = 2175
  const eqFadeIn = span(f, 2010, 2050);

  // Subtle camera breath
  g.camera(1 + 0.008 * Math.sin(f / 420), 0, 0, [960, 460]);

  // Top centered intrinsic mathematical equation (NO slide title, NO border bar)
  const introEqA = a * (1 - span(f, 1960, 2040));
  if (introEqA > 0.004) {
    tex(
      g,
      `${col(P.cyan, '\\text{MSA2 KV-Block Prefix Sharing}')}\\;:\\;\\text{Flat Trajectories}\\;\\longrightarrow\\;${col(P.green, '\\text{Compact Prefix Tree}')}`,
      960,
      86,
      30,
      {a: introEqA},
    );
  }
  if (eqFadeIn > 0.004) {
    tex(
      g,
      `${col(P.cyan, '\\mathcal{L}_{\\mathrm{Tree}}(\\theta)')} = ${col(P.gloss, '\\mathcal{L}_{\\mathrm{Flat}}(\\theta)')},\\qquad ${col(P.green, '\\nabla_{\\theta}\\mathcal{L}_{\\mathrm{Tree}}')} \\equiv ${col(P.gloss, '\\nabla_{\\theta}\\mathcal{L}_{\\mathrm{Flat}}')}`,
      960,
      86,
      32,
      {a: a * eqFadeIn, write: eqWrite},
    );
  }

  // Block geometry morph: flat layout spans x=210..1240 (w=53.6%) at stableFrames[0]=1203,
  // then folds cleanly into compact prefix tree on left x=130..940 while mask opens at x=1160..1700.
  const flatX0 = 230;
  const flatW = 148;
  const flatGap = 18;
  const flatStep = flatW + flatGap;
  const flatYs = [235, 375, 515, 655];
  const blockH = 60;

  const treeW = 104;
  const treeH = 52;
  const curW = mix(flatW, treeW, mergeT);
  const curH = mix(blockH, treeH, mergeT);

  // Tree target coordinates for the 12 unique KV blocks
  const T: Record<string, XY> = {
    P0: [130, 458],
    P1: [256, 458],
    P2: [392, 340],
    A1: [534, 240],
    A2: [656, 240],
    A3: [778, 240],
    B1: [534, 392],
    B2: [656, 392],
    C1: [392, 578],
    C2: [534, 524],
    D1: [534, 672],
    D2: [656, 672],
  };

  // Vertical dashed MSA2 KV-block boundary hairlines (glide smoothly with mergeT)
  const boundaryCols = [0, 1, 2, 3];
  for (let c = 0; c < boundaryCols.length; c++) {
    const bxFlat = flatX0 + c * flatStep - 9;
    const bxTree = c === 0 ? 122 : c === 1 ? 246 : c === 2 ? 380 : 522;
    const bx = mix(bxFlat, bxTree, mergeT);
    const ba = a * ramp(f, 120 + c * 25, 30) * mix(0.28, 0.42, mergeT);
    g.line([bx, 200, bx, 745], P.axis, 1.1, ba, false, false, true);
  }
  const boundLabelA = a * ramp(f, 1800, 35);
  ink(g, 'MSA2 KV-Block Boundaries · 沿 KV 块边界折叠', 330, 772, 20, boundLabelA, P.gloss, 'center', 'gloss');

  // Row labels on the left during flat phase (fade cleanly BEFORE vertical boundary glides left)
  const seqNames = ['Seq 1', 'Seq 2', 'Seq 3', 'Seq 4'];
  const seqSubs = ['Main', 'Compact', 'Rewrite', 'Sub-Agent'];
  const rowLabelOut = 1 - span(f, 1610, 1695);
  for (let r = 0; r < 4; r++) {
    const rowIn = ramp(f, 80 + r * 55, 30);
    const la = a * rowIn * rowLabelOut;
    if (la > 0.004) {
      mono(g, seqNames[r], 166, flatYs[r] + 20, 22, la, P.white, 'right');
      ink(g, seqSubs[r], 166, flatYs[r] + 46, 20, la * 0.72, P.gloss, 'right', 'gloss');
    }
  }

  // Tree edges (emerge smoothly as blocks fold into prefix tree)
  const edgeA = a * span(f, 1790, 1980);
  if (edgeA > 0.004) {
    const edgePairs: readonly [string, string, Ink][] = [
      ['P0', 'P1', P.cyan],
      ['P1', 'P2', P.cyan],
      ['P2', 'A1', P.gold],
      ['A1', 'A2', P.gold],
      ['A2', 'A3', P.gold],
      ['P2', 'B1', P.green],
      ['B1', 'B2', P.green],
      ['P1', 'C1', P.purple],
      ['C1', 'C2', P.purple],
      ['C1', 'D1', P.orange],
      ['D1', 'D2', P.orange],
    ];
    for (const [u, v, colEdge] of edgePairs) {
      const p0: XY = [T[u][0] + treeW, T[u][1] + treeH * 0.5];
      const p1: XY = [T[v][0], T[v][1] + treeH * 0.5];
      const pts = hPath(p0, p1, 20);
      g.path(pts, colEdge, 2.0, edgeA * 0.85, false);
    }
    // Single restrained focal hero pulse tracing the main shared trunk P0 -> P1 -> P2 -> A1 -> A2 -> A3
    const trunkRoute: XY[] = [
      [T.P0[0] + treeW * 0.5, T.P0[1] + treeH * 0.5],
      [T.P1[0] + treeW * 0.5, T.P1[1] + treeH * 0.5],
      [T.P2[0] + treeW * 0.5, T.P2[1] + treeH * 0.5],
      [T.A1[0] + treeW * 0.5, T.A1[1] + treeH * 0.5],
      [T.A2[0] + treeW * 0.5, T.A2[1] + treeH * 0.5],
      [T.A3[0] + treeW * 0.5, T.A3[1] + treeH * 0.5],
    ];
    matteStream(g, f, 1840, trunkRoute, 130, 1, P.cyan, edgeA * 0.95, 5.4, 6);
  }

  // Define all 21 flat blocks (13 unique targets? Wait: let's keep 12 unique blocks: P0,P1,P2, A1..A2, B1..B2, C1..C3, D1..D2 = 12!)
  // Let's keep A1,A2,A3 (3) + B1,B2 (2) + C1,C2 (2) + D1,D2 (2) + P0,P1,P2 (3) = 12 unique blocks total!
  const treeBlocks12: Record<string, XY> = {
    P0: [130, 458],
    P1: [256, 458],
    P2: [392, 340],
    A1: [534, 240],
    A2: [656, 240],
    A3: [778, 240],
    B1: [534, 392],
    B2: [656, 392],
    C1: [392, 578],
    C2: [534, 524],
    D1: [534, 672],
    D2: [656, 672],
  };

  type FlatItem = {
    row: number;
    colIdx: number;
    id: string;
    color: Ink;
    isDup: boolean; // duplicate copy that collapses into canonical node
    isSharedPrefix: boolean;
  };
  const items: FlatItem[] = [
    // Seq 1: P0, P1, P2, A1, A2, A3
    {row: 0, colIdx: 0, id: 'P0', color: P.cyan, isDup: false, isSharedPrefix: true},
    {row: 0, colIdx: 1, id: 'P1', color: P.cyan, isDup: false, isSharedPrefix: true},
    {row: 0, colIdx: 2, id: 'P2', color: P.cyan, isDup: false, isSharedPrefix: true},
    {row: 0, colIdx: 3, id: 'A1', color: P.gold, isDup: false, isSharedPrefix: false},
    {row: 0, colIdx: 4, id: 'A2', color: P.gold, isDup: false, isSharedPrefix: false},
    {row: 0, colIdx: 5, id: 'A3', color: P.gold, isDup: false, isSharedPrefix: false},
    // Seq 2: P0(dup), P1(dup), P2(dup), B1, B2
    {row: 1, colIdx: 0, id: 'P0', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 1, colIdx: 1, id: 'P1', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 1, colIdx: 2, id: 'P2', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 1, colIdx: 3, id: 'B1', color: P.green, isDup: false, isSharedPrefix: false},
    {row: 1, colIdx: 4, id: 'B2', color: P.green, isDup: false, isSharedPrefix: false},
    // Seq 3: P0(dup), P1(dup), C1, C2
    {row: 2, colIdx: 0, id: 'P0', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 2, colIdx: 1, id: 'P1', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 2, colIdx: 2, id: 'C1', color: P.purple, isDup: false, isSharedPrefix: true},
    {row: 2, colIdx: 3, id: 'C2', color: P.purple, isDup: false, isSharedPrefix: false},
    // Seq 4: P0(dup), P1(dup), C1(dup), D1, D2
    {row: 3, colIdx: 0, id: 'P0', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 3, colIdx: 1, id: 'P1', color: P.cyan, isDup: true, isSharedPrefix: true},
    {row: 3, colIdx: 2, id: 'C1', color: P.purple, isDup: true, isSharedPrefix: true},
    {row: 3, colIdx: 3, id: 'D1', color: P.orange, isDup: false, isSharedPrefix: false},
    {row: 3, colIdx: 4, id: 'D2', color: P.orange, isDup: false, isSharedPrefix: false},
  ];

  // Draw short horizontal connectors ONLY between consecutive node boxes (never slicing through text!)
  for (let r = 0; r < 4; r++) {
    const rowIn = ramp(f, 80 + r * 55, 30);
    const len = r === 0 ? 6 : r === 2 ? 4 : 5;
    const lineA = a * rowIn * (1 - mergeT) * 0.52;
    if (lineA > 0.004) {
      const yMid = flatYs[r] + blockH / 2;
      for (let c = 0; c < len - 1; c++) {
        const segIn = ramp(f, 80 + r * 55 + (c + 1) * 16, 24);
        const xStart = flatX0 + c * flatStep + flatW;
        const xEnd = flatX0 + (c + 1) * flatStep;
        g.line([xStart, yMid, xEnd, yMid], P.axis, 1.5, lineA * segIn);
      }
    }
  }

  // Draw duplicate copies first so canonical blocks always stay crisp on top
  const ordered = [...items.filter(it => it.isDup), ...items.filter(it => !it.isDup)];
  for (const it of ordered) {
    const rowIn = ramp(f, 80 + it.row * 55 + it.colIdx * 16, 28);
    const collapseA = it.isDup ? 1 - ease(clamp(mergeT * 1.15)) : 1;
    const itemA = a * rowIn * collapseA;
    if (itemA <= 0.004) continue;

    const fx = flatX0 + it.colIdx * flatStep;
    const fy = flatYs[it.row];
    const [tx, ty] = treeBlocks12[it.id];
    const x = mix(fx, tx, mergeT);
    const y = mix(fy, ty, mergeT);

    // When dupHi is active, redundant duplicate blocks cross-fade smoothly to coral -> orange
    const coralMix = it.isDup ? dupHi : 0;
    const dim = dupHi > 0.01 && !it.isSharedPrefix ? dimTo(1 - dupHi, 0.24) : 1;
    const finalA = itemA * dim;
    const c2 = it.color === P.green ? P.green : undefined;
    const c1 = it.color === P.green ? P.blue : it.color;

    if (coralMix > 0.005) {
      matteMorph(g, [x, y, curW, curH], c1, P.coral, coralMix, finalA, {
        fill2_0: c2,
        fill2_1: P.orange,
        dir: 'x',
        fillA: 0.90,
        st: 1.15,
        main: true,
      });
    } else {
      matteRect(g, [x, y, curW, curH], c1, finalA, {fill2: c2, dir: 'x', fillA: 0.90, st: 1.15, main: true});
    }
    mono(g, it.id, x + curW / 2, y + curH / 2, 22, finalA, P.bg);
  }

  // Redundant prefix spotlight box & brace during flattening critique (f = 1080..1650)
  if (dupHi > 0.004) {
    const bx = flatX0 - 10;
    const bw = 3 * flatStep - 6;
    surroundRect(g, [bx, 222, bw, 508], P.coral, a * dupHi * 0.9, {st: 1.8, dashed: true});
    hBrace(g, bx, bx + bw, 742, 1, P.coral, a * dupHi, 14);
    ink(g, '8 Redundant Prefix Blocks · 重复前向计算', bx + bw / 2, 782, 22, a * dupHi, P.coral);
  }

  // Merged savings callout below prefix tree
  const savedA = a * span(f, 1910, 2020);
  if (savedA > 0.004) {
    ink(g, '20 → 12 Unique KV Blocks (−40% FLOPs)', 490, 816, 24, savedA, P.green, 'center', 'number', 700);
  }

  // ── Right Hero: Crisp 12×12 Matte Tree-Attention Mask Matrix ──
  if (maskA > 0.004) {
    const nodes = ['P0', 'P1', 'P2', 'A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'] as const;
    const nodeColors: Ink[] = [
      P.cyan, P.cyan, P.cyan,
      P.gold, P.gold, P.gold,
      P.green, P.green,
      P.purple, P.purple,
      P.orange, P.orange,
    ];
    // Ancestor index lists (inclusive) for exact tree causal mask
    const ancestors: number[][] = [
      [0],
      [0, 1],
      [0, 1, 2],
      [0, 1, 2, 3],
      [0, 1, 2, 3, 4],
      [0, 1, 2, 3, 4, 5],
      [0, 1, 2, 6],
      [0, 1, 2, 6, 7],
      [0, 1, 8],
      [0, 1, 8, 9],
      [0, 1, 8, 10],
      [0, 1, 8, 10, 11],
    ];

    const mx0 = 1170;
    const my0 = 232;
    const cell = 42;
    const mSize = 12 * cell;

    // Subtle sweeping row spotlight after mask settles (f = 2130..2480)
    const sweepActive = spotWin(f, 2120, 2170, 2440, 2500);
    const activeRowF = mix(0, 11, span(f, 2140, 2470));

    // Crisp outer matrix frame
    g.rect([mx0 - 2, my0 - 2, mSize + 4, mSize + 4], P.axis, 1.2, a * maskA * 0.7, true);

    for (let r = 0; r < 12; r++) {
      const rowFocus = sweepActive > 0.01 ? Math.exp(-Math.pow((r - activeRowF) * 1.4, 2)) : 0;
      const rowAlpha = mix(1, mix(0.24, 1, rowFocus), sweepActive);
      const ancSet = ancestors[r];
      for (let c = 0; c <= r; c++) {
        const cx = mx0 + c * cell + 2;
        const cy = my0 + r * cell + 2;
        const cw = cell - 4;
        const allowed = ancSet.includes(c);
        if (allowed) {
          const rowC1 = nodeColors[r] === P.green ? P.blue : nodeColors[r];
          const rowC2 = nodeColors[r] === P.green ? P.green : undefined;
          matteRect(g, [cx, cy, cw, cw], rowC1, a * maskA * rowAlpha, {
            fill2: rowC2,
            dir: 'y',
            fillA: 0.90,
            line: P.white,
            st: 1.0,
            main: false,
          });
        } else {
          // Cross-branch masked out cell (shows sparse tree structure!)
          g.rect([cx, cy, cw, cw], P.axis, 0.8, a * maskA * 0.22 * rowAlpha);
        }
      }
      // Quiet row labels on left of matrix
      mono(g, nodes[r], mx0 - 12, my0 + r * cell + cell / 2, 20, a * maskA * rowAlpha, nodeColors[r], 'right');
    }

    // Gliding 1.5px gold SurroundingRectangle tracking active mask row during sweep
    if (sweepActive > 0.004) {
      const ry = my0 + activeRowF * cell;
      surroundRect(g, [mx0 - 3, ry - 1, mSize + 6, cell + 2], P.gold, a * maskA * sweepActive * 0.92, {st: 1.5});
    }

    // Column labels along top (every 2nd or compact subset? Let's show key trunk & branch headers)
    mono(g, 'P0..P2', mx0 + 1.5 * cell, my0 - 18, 20, a * maskA, P.cyan);
    mono(g, 'A', mx0 + 4.5 * cell, my0 - 18, 20, a * maskA, P.gold);
    mono(g, 'B', mx0 + 7.0 * cell, my0 - 18, 20, a * maskA, P.green);
    mono(g, 'C', mx0 + 9.0 * cell, my0 - 18, 20, a * maskA, P.purple);
    mono(g, 'D', mx0 + 11.0 * cell, my0 - 18, 20, a * maskA, P.orange);

    // Mask caption below
    ink(g, 'Tree-Attention Mask · 树形注意力掩码', mx0 + mSize / 2, my0 + mSize + 32, 22, a * maskA, P.white);
    ink(g, 'Exact Gradient Equivalence', mx0 + mSize / 2, my0 + mSize + 64, 22, a * span(f, 2200, 2290), P.green, 'center', 'anchor', 700);
  }

  cite(g, 'Fig 25a', 1800, 862, a * ramp(f, 1520, 40));
}

// ── Scene 2: Main-Path-First Packing (Fig 25b, 2350f, stableFrames: [1094, 1998]) ──
export function mainPathFirstPacking(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 270 "M", 576 "insertion-order", 918 "duplicated", 1038 "eroding",
  // 1230 "Main-Path-First", 1380 "root-to-leaf trunk", 1572 "sibling branches",
  // 1878 "MSA2 indexer", 2028 "context parallelism"
  const dupSpot = spotWin(f, 840, 930, 1180, 1270);
  const mpfOn = span(f, 1210, 1300);
  const topDim = dimTo(1 - mpfOn, 0.24);
  const botVis = mix(0.24, 1, mpfOn);

  // Top centered capacity equation (floating directly on #000000)
  tex(
    g,
    `\\text{Fixed Training Row Capacity} = ${col(P.gold, 'M')} \\qquad\\bigl(${col(P.cyan, '12\\;\\text{KV Blocks}')}\\bigr)`,
    960,
    82,
    30,
    {a},
  );

  // Shared horizontal coordinate system for both packing tracks (x: 260..1640, W=1380 -> 71.9% width!)
  const rx0 = 260;
  const unitW = 115; // 12 * 115 = 1380
  const rx1 = rx0 + 12 * unitW;
  const rowH = 58;

  // Vertical capacity limit hairline M spanning both tracks
  const mLineA = a * ramp(f, 160, 35);
  g.line([rx1, 186, rx1, 668], P.gold, 1.5, mLineA * 0.65, false, true, true);
  tex(g, col(P.gold, 'M'), rx1, 166, 26, {a: mLineA});

  type PackSeg = {u0: number; len: number; label: string; color: Ink; dup?: boolean};

  // ── TOP TRACK: Insertion-Order Packing (y = 212..362) ──
  const topY1 = 212;
  const topY2 = 294;
  const topIn = ramp(f, 90, 35);
  ink(g, 'Insertion-Order Packing', rx0, 184, 24, a * topIn * topDim, P.white, 'left', 'anchor', 700);
  ink(g, '按插入顺序打包', rx0 + 292, 184, 22, a * topIn * topDim, P.gloss, 'left', 'gloss');

  // Quiet row baseline rails (main: true)
  for (let r = 0; r < 2; r++) {
    const ry = r === 0 ? topY1 : topY2;
    g.line([rx0, ry + rowH + 2, rx1, ry + rowH + 2], P.axis, 1.2, a * topIn * topDim * 0.55, false, true);
    mono(g, `Row ${r + 1}`, rx0 - 18, ry + rowH / 2, 21, a * topIn * topDim, P.gloss, 'right');
  }

  const insRow1: PackSeg[] = [
    {u0: 0, len: 3, label: 'P0..P2', color: P.cyan},
    {u0: 3, len: 2, label: 'B1..B2', color: P.green},
    {u0: 5, len: 2, label: 'P0..P1', color: P.cyan, dup: true},
    {u0: 7, len: 3, label: 'C1..C3', color: P.purple},
  ];
  const insRow2: PackSeg[] = [
    {u0: 0, len: 3, label: 'P0..P2', color: P.cyan, dup: true},
    {u0: 3, len: 4, label: 'A1..A4', color: P.gold},
    {u0: 7, len: 3, label: 'P0..P1,C1', color: P.cyan, dup: true},
    {u0: 10, len: 2, label: 'D1..D2', color: P.orange},
  ];

  const drawPackSeg = (seg: PackSeg, ry: number, enterT: number, trackA: number, dupT: number, slideFromX = 0) => {
    const sa = a * enterT * trackA;
    if (sa <= 0.004) return;
    const x = rx0 + seg.u0 * unitW + 2 + mix(slideFromX, 0, enterT);
    const w = seg.len * unitW - 4;
    const c1 = seg.color === P.green ? P.blue : seg.color;
    const c2 = seg.color === P.green ? P.green : undefined;
    if (seg.dup && dupT > 0.005) {
      matteMorph(g, [x, ry, w, rowH], c1, P.coral, dupT, sa, {
        fill2_0: c2,
        fill2_1: P.orange,
        dir: 'x',
        fillA: 0.90,
        st: 1.25,
        main: true,
      });
    } else {
      matteRect(g, [x, ry, w, rowH], c1, sa, {fill2: c2, dir: 'x', fillA: 0.90, st: 1.25, main: true});
    }
    mono(g, seg.label, x + w / 2, ry + rowH / 2, 21, sa, P.bg);
    if (seg.dup && dupT > 0.005) {
      surroundRect(g, [x - 3, ry - 3, w + 6, rowH + 6], P.coral, sa * dupT, {st: 1.8});
    }
  };

  insRow1.forEach((s, i) => drawPackSeg(s, topY1, ramp(f, 520 + i * 55, 34), topDim, dupSpot, 80));
  insRow2.forEach((s, i) => drawPackSeg(s, topY2, ramp(f, 640 + i * 55, 34), topDim, dupSpot, 80));

  // Duplication callout on right of top track
  const dupNoteA = a * ramp(f, 900, 35) * topDim;
  if (dupNoteA > 0.004) {
    ink(g, '3× Duplicated', rx1 + 22, topY1 + 52, 22, dupNoteA, P.coral, 'left', 'anchor', 700);
    ink(g, '深前缀跨行复制', rx1 + 22, topY1 + 84, 20, dupNoteA, P.gloss, 'left', 'gloss');
  }

  // ── BOTTOM TRACK: Main-Path-First Packing (y = 480..630) ──
  const botY1 = 482;
  const botY2 = 564;
  ink(g, 'Main-Path-First Packing', rx0, 454, 24, a * topIn * botVis, P.green, 'left', 'anchor', 700);
  ink(g, '主路径优先打包', rx0 + 300, 454, 22, a * topIn * botVis, P.gloss, 'left', 'gloss');

  // Empty capacity-M rails visible from start (guarantees balanced vertical extent at stableFrames[0]=1094)
  for (let r = 0; r < 2; r++) {
    const ry = r === 0 ? botY1 : botY2;
    g.line([rx0, ry + rowH + 2, rx1, ry + rowH + 2], P.axis, 1.2, a * topIn * botVis * 0.65, false, true);
    mono(g, `Row ${r + 1}`, rx0 - 18, ry + rowH / 2, 21, a * topIn * botVis, P.gloss, 'right');
  }

  // Main trunk slides intact onto Row 1 first (f = 1310..1460)
  const trunkT = span(f, 1310, 1455);
  const sib1T = span(f, 1495, 1595);
  const sib2T = span(f, 1580, 1715);

  const mpfRow1: readonly [PackSeg, number][] = [
    [{u0: 0, len: 3, label: 'P0..P2', color: P.cyan}, trunkT],
    [{u0: 3, len: 4, label: 'A1..A4 (Longest Trunk)', color: P.gold}, trunkT],
    [{u0: 7, len: 2, label: 'B1..B2', color: P.green}, sib1T],
  ];
  const mpfRow2: readonly [PackSeg, number][] = [
    [{u0: 0, len: 2, label: 'P0..P1', color: P.cyan}, sib2T],
    [{u0: 2, len: 3, label: 'C1..C3', color: P.purple}, sib2T],
    [{u0: 5, len: 2, label: 'D1..D2', color: P.orange}, sib2T],
  ];

  for (const [seg, t] of mpfRow1) drawPackSeg(seg, botY1, t, 1, 0, -110);
  for (const [seg, t] of mpfRow2) drawPackSeg(seg, botY2, t, 1, 0, -90);

  // Subtle gold bracket + single restrained focal pulse gliding along the intact trunk on Row 1
  const trunkBraceA = a * span(f, 1440, 1510);
  if (trunkBraceA > 0.004) {
    surroundRect(g, [rx0 - 2, botY1 - 4, 7 * unitW + 4, rowH + 8], P.gold, trunkBraceA * 0.85, {st: 1.6});
    matteStream(
      g,
      f,
      1480,
      [
        [rx0, botY1 - 4],
        [rx0 + 7 * unitW, botY1 - 4],
      ],
      110,
      1,
      P.gold,
      trunkBraceA * 0.95,
      5.2,
      6,
    );
  }

  // Zero-duplication readout on right of bottom track
  const zeroA = a * span(f, 1660, 1760);
  if (zeroA > 0.004) {
    ink(g, '0× Deep Dup', rx1 + 22, botY1 + 52, 22, zeroA, P.green, 'left', 'anchor', 700);
    ink(g, '消除深前缀复制', rx1 + 22, botY1 + 84, 20, zeroA, P.gloss, 'left', 'gloss');
  }

  // Quiet saved-compute empty slack indicator on Row 2
  const slackA = a * span(f, 1700, 1790);
  if (slackA > 0.004) {
    g.rect([rx0 + 7 * unitW + 4, botY2 + 4, 5 * unitW - 8, rowH - 8], P.green, 1.3, slackA * 0.65, false, true);
    ink(g, 'Reclaimed Capacity · 释放算力', rx0 + 9.5 * unitW, botY2 + rowH / 2, 20, slackA, P.green);
  }

  // ── Quiet bottom companion icons (NO boxes, floating cleanly at y = 740..845) ──
  const idxA = a * ramp(f, 1830, 35);
  if (idxA > 0.004) {
    // Miniature matte tree-aware indexer glyph
    const ix = 390;
    const iy = 785;
    g.line([ix - 48, iy, ix - 16, iy - 18], P.cyan, 1.6, idxA);
    g.line([ix - 48, iy, ix - 16, iy + 18], P.cyan, 1.6, idxA);
    g.dot(ix - 48, iy, 5.5, P.cyan, idxA);
    g.dot(ix - 16, iy - 18, 5.5, P.gold, idxA);
    g.dot(ix - 16, iy + 18, 5.5, P.green, idxA);
    ink(g, 'Tree-Aware MSA2 Indexer', ix + 10, iy - 12, 22, idxA, P.white, 'left', 'anchor', 700);
    ink(g, '树感知 MSA2 索引器', ix + 10, iy + 18, 20, idxA, P.gloss, 'left', 'gloss');
  }

  const cpA = a * ramp(f, 1935, 35);
  if (cpA > 0.004) {
    // 4 equal-height matte cyan balance bars
    const cx = 1230;
    const cy = 785;
    for (let k = 0; k < 4; k++) {
      matteRect(g, [cx - 72 + k * 14, cy - 16, 10, 32], P.cyan, cpA, {fillA: 0.85, line: P.white, st: 0.9, main: false});
    }
    ink(g, 'Scan-Balanced CP', cx + 4, cy - 12, 22, cpA, P.white, 'left', 'anchor', 700);
    ink(g, '扫描工作量均衡切分', cx + 4, cy + 18, 20, cpA, P.gloss, 'left', 'gloss');
  }

  const zeroApproxA = a * ramp(f, 2170, 35);
  if (zeroApproxA > 0.004) {
    tex(g, `${col(P.green, '\\Delta\\mathcal{L} = 0')}`, 955, 785, 28, {a: zeroApproxA});
  }

  cite(g, 'Fig 25b', 1800, 862, a * ramp(f, 450, 40));
}

// ── Scene 3: Rollout-Driven EPLB Three Stages (Fig 26, 2331f, stableFrames: [1092, 1981]) ──
export function rolloutDrivenEplb(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 468 "step n minus 1", 798 "Expert Shuffle", 1026 "intra-node",
  // 1086 "Duplication", 1242 "zero resident", 1548 "replica placement",
  // 1782 "15 percent", 1926 "18 percent", 2106 "6 percent"
  const shufT = span(f, 770, 940);
  const dupT = span(f, 1030, 1290);
  const statT = span(f, 1465, 1645);

  // Top centered feedback equation (floating cleanly on #000000)
  tex(
    g,
    `${col(P.coral, '\\text{Rollout}_{n-1}')}\\;\\xrightarrow{\\;${col(P.cyan, '\\text{EPLB}')}\\;}\\;${col(P.blue, '\\text{Train}_{n-1}')}\\;\\longrightarrow\\;${col(P.green, '\\text{Rollout}_{n}')}`,
    960,
    84,
    30,
    {a},
  );

  // ── Left Hero: 16-Expert Living Load Histogram (x: 130..1130 -> 52.1% width, y: 220..700 -> 53.9% height) ──
  const gx0 = 140;
  const gx1 = 1140;
  const gyTop = 230;
  const gyBot = 680;
  const gH = gyBot - gyTop;
  const chartIn = ramp(f, 90, 36);

  // Quiet horizontal gridlines directly on pure black
  const gridFracs = [0, 0.25, 0.5, 0.75, 1.0];
  hGrid(
    g,
    gx0,
    gx1,
    gridFracs.map(v => gyBot - v * gH),
    a * chartIn,
    {alpha: 0.26},
  );
  // Crisp axes
  g.line([gx0, gyBot, gx1, gyBot], P.white, 1.4, a * chartIn * 0.8, false, true);
  g.line([gx0, gyTop, gx0, gyBot], P.white, 1.4, a * chartIn * 0.8, false, true);
  ink(g, '100%', gx0 - 14, gyTop, 20, a * chartIn * 0.7, P.gloss, 'right', 'number');
  ink(g, '50%', gx0 - 14, gyBot - gH * 0.5, 20, a * chartIn * 0.7, P.gloss, 'right', 'number');
  ink(g, '0%', gx0 - 14, gyBot, 20, a * chartIn * 0.7, P.gloss, 'right', 'number');

  // Target balanced mean hairline
  const meanY = gyBot - 0.48 * gH;
  g.line([gx0, meanY, gx1, meanY], P.gold, 1.4, a * chartIn * 0.75, false, false, true);
  ink(g, 'Balanced Mean', gx1 - 6, meanY - 16, 20, a * chartIn * 0.85, P.gold, 'right', 'gloss');

  // Vertical dashed node boundary separating Node 0 (slots 0..7) and Node 1 (slots 8..15)
  const midX = (gx0 + gx1) * 0.5;
  g.line([midX, gyTop - 22, midX, gyBot + 16], P.axis, 1.4, a * chartIn * 0.75, false, false, true);
  ink(g, 'Node 0', gx0 + 14, gyTop - 26, 22, a * chartIn, P.gloss, 'left');
  ink(g, 'Node 1', gx1 - 14, gyTop - 26, 22, a * chartIn, P.gloss, 'right');

  // 16 experts: initial skewed loads (Node 0 overloaded, Node 1 underloaded)
  const initLoads = [0.60, 0.94, 0.88, 0.50, 0.46, 0.82, 0.42, 0.38, 0.24, 0.28, 0.20, 0.34, 0.26, 0.30, 0.22, 0.28];
  // Expert swap mapping during Cross-Node Shuffle: 2 <-> 10, 5 <-> 14
  const slotAfterShuffle = [0, 1, 10, 3, 4, 14, 6, 7, 8, 9, 2, 11, 12, 13, 5, 15];
  // Loads after Intra-Node Temp-Buffer Duplication (hot experts 1, 2, 5 split cleanly!)
  const dupLoads = [0.54, 0.49, 0.46, 0.48, 0.46, 0.44, 0.45, 0.44, 0.42, 0.44, 0.42, 0.45, 0.43, 0.44, 0.42, 0.44];
  // Final Step-n Static Resident Placement loads
  const statLoads = [0.48, 0.49, 0.47, 0.48, 0.47, 0.48, 0.46, 0.47, 0.47, 0.48, 0.46, 0.48, 0.47, 0.47, 0.46, 0.48];

  const slotStep = (gx1 - gx0 - 24) / 16;
  const barW = slotStep - 10;
  const slotX = (s: number) => gx0 + 14 + s * slotStep + (s >= 8 ? 6 : -4);

  for (let i = 0; i < 16; i++) {
    const isHot = i === 1 || i === 2 || i === 5;
    const isSwapped = i === 2 || i === 5 || i === 10 || i === 14;
    const x0 = slotX(i);
    const x1 = slotX(slotAfterShuffle[i]);
    // Smooth parabolic arc lift only for swapped bars (visual clarity, stays well inside y bounds)
    const cx = mix(x0, x1, shufT);

    const hInit = initLoads[i];
    const hAfterDup = mix(hInit, dupLoads[i], dupT);
    const hNow = mix(hAfterDup, statLoads[i], statT);
    const bh = hNow * gH * ramp(f, 130 + i * 14, 30);
    const by = gyBot - bh;

    const baseCol = isHot ? P.coral : i < 8 ? P.blue : P.lightCyan;
    const baseCol2 = isHot ? P.orange : i < 8 ? P.lightCyan : P.cyan;
    const midCol = isHot ? P.blue : baseCol;
    const midCol2 = isHot ? P.lightCyan : baseCol2;
    const finalCol = i < 8 ? P.blue : P.cyan;

    // Smooth two-phase adjacent-hue gradient transition: base -> mid (on dupT) -> teal-emerald (on statT)
    if (statT > 0.005) {
      matteMorph(g, [cx, by, barW, bh], midCol, finalCol, statT, a * chartIn, {
        fill2_0: midCol2,
        fill2_1: P.green,
        dir: 'y',
        fillA: 0.90,
        st: 1.2,
        main: true,
      });
    } else if (dupT > 0.005 && isHot) {
      matteMorph(g, [cx, by, barW, bh], baseCol, midCol, dupT, a * chartIn, {
        fill2_0: baseCol2,
        fill2_1: midCol2,
        dir: 'y',
        fillA: 0.90,
        st: 1.2,
        main: true,
      });
    } else {
      matteRect(g, [cx, by, barW, bh], baseCol, a * chartIn, {
        fill2: baseCol2,
        dir: 'y',
        fillA: 0.90,
        st: 1.2,
        main: true,
      });
    }

    // During Temp-Buffer Duplication, draw crisp dashed temp-buffer replica outline above split hot bar
    if (isHot && dupT > 0.01 && statT < 0.99) {
      const ghostA = a * dupT * (1 - statT);
      const ghostH = (hInit - dupLoads[i]) * gH;
      g.rect([cx, by - ghostH, barW, ghostH], P.cyan, 1.3, ghostA * 0.72, false, true);
    }

    // Subtle bar index along bottom (cleanly fade swapped labels out during horizontal crossover)
    const swapLabelVis = isSwapped ? clamp(1 - spotWin(f, 740, 768, 942, 970)) : 1;
    if ((i % 2 === 0 || isHot) && swapLabelVis > 0.004) {
      mono(g, `E${i}`, cx + barW / 2, gyBot + 20, 20, a * chartIn * 0.78 * swapLabelVis, P.gloss);
    }
  }

  // Curved Shuffle swap arcs above the histogram during Cross-Node Shuffle
  const swapArcA = a * spotWin(f, 755, 815, 960, 1025);
  if (swapArcA > 0.004) {
    const pA: XY = [slotX(2) + barW / 2, gyTop + 18];
    const pB: XY = [slotX(10) + barW / 2, gyTop + 18];
    g.bezier(pA, [pA[0], gyTop - 58], [pB[0], gyTop - 58], pB, P.gold, {st: 2.2, a: swapArcA, arrow: true});
    const arcPts = bezPts(pA, [pA[0], gyTop - 58], [pB[0], gyTop - 58], pB, 28);
    matteStream(g, f, 770, arcPts, 76, 1, P.gold, swapArcA, 5.6, 6);
    ink(g, 'W + Optimizer States', (pA[0] + pB[0]) / 2, gyTop - 54, 21, swapArcA, P.gold, 'center', 'anchor', 700);
  }

  // Zero-resident-memory annotation cleanly above the histogram & clear of vertical node divider (y < 208)
  const dupNoteA = a * spotWin(f, 1040, 1110, 1410, 1475);
  if (dupNoteA > 0.004) {
    ink(g, 'Temp-Buffer Replica (0 Resident Mem)', midX, 144, 22, dupNoteA, P.cyan, 'center', 'anchor', 700);
    ink(g, '复用逐层临时缓冲  零常驻显存开销', midX, 174, 20, dupNoteA, P.gloss);
  }

  // 3 Minimalist phase ticks below histogram (ZERO "Stage 1/2/3" text!)
  const phases: readonly [string, string, Ink, number][] = [
    ['Cross-Node Shuffle', '跨节点迁移', P.gold, spotWin(f, 740, 800, 990, 1040)],
    ['Temp-Buffer Dup', '零常驻复制', P.cyan, spotWin(f, 1005, 1065, 1425, 1475)],
    ['Static EPLB', '静态驻留部署', P.green, ramp(f, 1455, 35)],
  ];
  phases.forEach(([en, zh, colP, active], idx) => {
    const px = 290 + idx * 345;
    const py = 768;
    const pa = a * ramp(f, 580 + idx * 40, 30) * dimTo(active, 0.34);
    g.dot(px - 108, py, 6, colP, pa);
    ink(g, en, px - 92, py - 10, 22, pa, colP, 'left', 'anchor', 700);
    ink(g, zh, px - 92, py + 18, 20, pa, P.gloss, 'left', 'gloss');
  });

  // ── Right Hero: 3 Crisp Matte Measured Gain Bars (x: 1245..1765) ──
  const bx0 = 1265;
  const maxBarW = 370;
  const gains: readonly [string, string, number, string, Ink, number][] = [
    ['Train Efficiency', '训练效率', 15, '~15%', P.cyan, 1745],
    ['Rollout Decode', '采样解码', 18, '+18%', P.green, 1885],
    ['Rollout Prefill', '小 EP 预填充', 6, '+6%', P.gold, 2065],
  ];
  const rightAxisA = a * ramp(f, 1700, 35);
  if (rightAxisA > 0.004) {
    g.line([bx0, 270, bx0, 680], P.axis, 1.4, rightAxisA * 0.85, false, true);
  }
  gains.forEach(([en, zh, val, numStr, colG, tStart], idx) => {
    const gt = span(f, tStart, tStart + 65);
    if (gt <= 0.004) return;
    const gy = 305 + idx * 135;
    const bw = (val / 20) * maxBarW * gt;
    matteRect(g, [bx0 + 2, gy, bw, 46], colG, a * gt, {
      dir: 'x',
      fillA: 0.92,
      line: P.white,
      st: 1.25,
      main: true,
    });
    ink(g, numStr, bx0 + bw + 18, gy + 22, 34, a * gt, colG, 'left', 'number', 700);
    ink(g, en, bx0 + 6, gy - 22, 22, a * gt, P.white, 'left', 'anchor', 700);
    ink(g, zh, bx0 + 206, gy - 22, 20, a * gt, P.gloss, 'left', 'gloss');
  });

  // Subtle focal data pulse from histogram into gain axis once gains unlock
  if (f >= 1740) {
    matteStream(g, f, 1740, hPath([gx1 + 12, meanY], [bx0 - 12, meanY], 20), 85, 2, P.green, a * ramp(f, 1740, 30) * 0.9, 5.2, 6);
  }

  cite(g, 'Fig 26', 1800, 862, a * ramp(f, 180, 40));
}
