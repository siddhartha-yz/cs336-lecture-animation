// Act 2.6–2.7: fine-grained block-sparse attention (Eq 2, 8× finer) and why B_k = 16 beats B_k = 1.
import {
  Clock, Stage, P, at, check, clamp, col, cross, dimTo, hash, ink, intervals, mix, on, ramp, tex,
  vAi, vBk, vHq, vK,
} from './kit';

// ── 2.6 ─────────────────────────────────────────────────────────────────────
// 12 dispersed relevant token spikes along the 64-slot context strip.
const SIGNALS = [3, 9, 14, 19, 24, 30, 35, 41, 46, 51, 56, 61];
// Coarse MSA v1 (16 big blocks of 4 fine slots) can only afford 3 bulky blocks (slots 8..11, 28..31, 44..47).
const COARSE_PICK = [2, 7, 11];

export function blockSparse(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  g.camera(mix(1, 1.025, ramp(f, at(b, 'decoupling'), 700)), 0, 0, [960, 460]);

  const X0 = 160, W = 1600, CW16 = W/16, CW64 = W/64;
  const fineOn = on(b, 'bk16', 40);
  const topDim = dimTo(1-fineOn*.55, .42);

  // Header & Eq 2.
  ink(g, 'Fine-Grained Block-Sparse Attention · 细粒度块稀疏注意力', X0, 86, 30, Math.max(base*.85, on(b, 'fine', 30)), P.white, 'left');
  const eq2 = `${vAi} = \\bigcup_{b\\in\\operatorname{TopK}(i,\\,${vK})} \\mathcal{B}_{b}`;
  tex(g, eq2, X0+W, 92, 34, {align:'right', a:on(b, 'eq2', 16), write:on(b, 'eq2', 48), glow:8*on(b, 'eq2', 40)});

  // Upper track: MSA v1 bulky blocks (B_k = 128, k = 16).
  const Y1 = 204, H1 = 58;
  const origA = Math.max(base*.5, on(b, 'original', 30))*topDim;
  const b128A = on(b, 'b128', 30)*topDim;
  intervals(g, [X0, Y1, W, H1], 16, origA, {
    c1:P.axis, c2:P.blue, hi1:P.orange, hi2:P.coral, base:.28,
    lit:i => COARSE_PICK.includes(i) ? on(b, 'bulky', 36) : 0, glow:8,
  });
  // Dispersed gold needles along the context strip (some missed by bulky blocks!).
  SIGNALS.forEach((s, idx) => {
    const sx = X0+(s+.5)*CW64;
    const hit = COARSE_PICK.includes(Math.floor(s/4));
    const na = Math.max(base*.4, on(b, 'original', 30))*ramp(f, 10+idx*3, 24);
    g.line([sx, Y1-16, sx, Y1+H1+8], P.gold, 2.5, na*(hit ? 1 : .85), false, false, false, hit ? 8 : 4);
    g.dot(sx, Y1-18, 4.5, P.gold, na, false, 6);
  });
  ink(g, 'MSA v1 · Bulky Blocks', X0, Y1-40, 24, origA, P.coral, 'left');
  tex(g, `${vBk} = 128,\\; ${vK} = 16`, X0+W, Y1-40, 30, {align:'right', a:b128A, write:on(b, 'b128', 40)});
  ink(g, 'Wasted Irrelevant Tokens Inside Bulky Blocks · 巨块包含大量无关词元', X0+W/2, Y1+H1+28, 22,
    on(b, 'bulky', 30)*topDim, P.coral);

  // Center bridge: S-shaped Part-3 zoomRibbon splitting 1 bulky block (B_k=128) into 8 sleek blocks (B_k=16) + Decoupling note.
  const Y2 = 556, H2 = 58;
  const decA = on(b, 'sharedkv', 30);
  const zm = on(b, 'bk16', 48);
  // Highlight block #7 in top bar zooming out into 8 fine blocks (slots 24..31 in bottom bar) via Part-3 zoomRibbon!
  g.zoomRibbon([X0+7*CW16, X0+8*CW16, Y1+H1], [X0+24*CW64, X0+36*CW64, Y2], P.cyan, {
    fill2:P.green, line:P.lightCyan, st:1.8, a:.65*zm, fillAlpha:.16, t:ramp(f, at(b, 'bk16'), 55), glow:8,
  });

  // Left of zoomRibbon: Shared-KV decoupling badge.
  tex(g, `${vHq} = 128`, 380, 392, 40, {a:on(b, 'q128', 16), write:on(b, 'q128', 40), glow:8});
  ink(g, 'Compute Density Decoupled from Block Size', 380, 440, 22, decA, P.cyan);
  ink(g, '查询头拉满算力密度 · 与块大小解耦', 380, 482, 22, on(b, 'indep', 30), P.gloss);

  // Right of zoomRibbon: 2,048-token budget identity!
  const budA = on(b, 'budget', 16);
  const budTex = `16 \\times 128 = 128 \\times 16 = ${col(P.gold, '2{,}048')}`;
  tex(g, budTex, 1440, 404, 38, {a:budA, write:on(b, 'budget', 50), glow:10*on(b, 'x8', 30)});
  ink(g, 'Exact Same 2,048-Token Attention Budget · 完全相同预算', 1440, 456, 22, budA, P.gloss);

  // Lower track: MSA2 fine-grained blocks (B_k = 16, k = 128).
  const k128A = on(b, 'k128', 30);
  intervals(g, [X0, Y2, W, H2], 64, Math.max(base*.25, fineOn), {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.22,
    lit:i => {
      const idx = SIGNALS.indexOf(i);
      return idx < 0 ? 0 : ramp(f, at(b, 'bk16')+10*idx, 28);
    }, glow:14,
  });
  // Precision golden pins clicking onto every single dispersed signal.
  SIGNALS.forEach((s, idx) => {
    const sx = X0+(s+.5)*CW64;
    const hitA = ramp(f, at(b, 'capture')+8*idx, 24);
    g.dot(sx, Y2+H2/2, 5.5, P.gold, hitA, false, 8);
  });
  ink(g, 'MSA2 · Fine-Grained Blocks', X0, Y2+H2+36, 24, fineOn, P.green, 'left');
  tex(g, `${vBk} = 16,\\; ${vK} = 128`, X0+W, Y2+H2+38, 34, {
    align:'right', a:k128A, write:on(b, 'k128', 44), glow:10*on(b, 'x8', 30),
  });

  // Bottom centerpiece victory readout: 8× Finer Selection Granularity.
  const x8A = on(b, 'x8', 16);
  tex(g, `8\\times`, 640, 774, 68, {a:x8A, write:on(b, 'x8', 44), color:P.gold, glow:16});
  ink(g, 'Finer Selection Granularity · 选择粒度整整细化 8×', 750, 756, 28, on(b, 'gran', 30), P.white, 'left');
  ink(g, 'Captures Dispersed Long-Context Clues Precisely · 精准捞起离散线索', 750, 800, 22, on(b, 'dispersed', 30), P.green, 'left');
}

// ── 2.7 ─────────────────────────────────────────────────────────────────────
export function granularity(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);

  // Top granularity spectrum ruler: B_k = 128 ← B_k = 16 (sweet spot) → B_k = 1.
  const RX0 = 260, RX1 = 1660, RY = 136;
  const x128 = RX0, x16 = 960, x1 = RX1;
  g.line([RX0, RY, RX1, RY], P.axis, 3, base, false, true);
  // Sweet spot glow zone around B_k = 16.
  const at16 = on(b, 'at16', 36);
  g.gradRect([x16-140, RY-8, 280, 16], P.cyan, P.green, {a:.75*at16, line:P.white, st:0, glow:14});
  ([[x128, '128', P.gloss], [x16, '16', P.gold], [x1, '1', P.coral]] as const).forEach(([x, s, c]) => {
    g.line([x, RY-14, x, RY+14], c, 2.5, base);
    tex(g, `${vBk} = ${s}`, x, RY-36, s === '16' ? 34 : 28, {a:base, color:c, glow:s === '16' ? 10*at16 : 0});
  });
  // Sliding pointer: probes right to B_k = 1 on bk1, then locks cleanly at B_k = 16 on stops/at16.
  const go1 = ramp(f, at(b, 'token'), 90), back16 = ramp(f, at(b, 'stops'), 75);
  const px = mix(mix(x16, x1, go1), x16, back16);
  g.dot(px, RY, 12, back16 > .5 ? P.green : P.coral, base, true, 14);
  g.dot(px, RY, 4.5, P.white, base);

  // Left zone (x = 110..480, dim): B_k = 128 coarse block.
  const lDim = base*dimTo(1-at16, .35);
  ink(g, 'Coarse · 粗粒度浪费', 290, 240, 24, lDim, P.gloss);
  g.gradRect([140, 282, 300, 74], P.axis, P.blue, {a:.45*lDim, line:P.gloss, st:1.5});
  ink(g, '128 Tokens / Block', 290, 319, 22, lDim, P.white);
  ink(g, 'Too Bulky · 选块粒度过粗', 290, 396, 22, lDim, P.gloss);

  // Right zone (x = 1410..1810, coral warning): B_k = 1 token-level fragmentation storm.
  const rA = on(b, 'bk1', 36);
  const rDim = rA*dimTo(1-on(b, 'retain', 40), .44);
  ink(g, 'Token-Level Fragmentation', 1610, 232, 24, rDim, P.coral);
  ink(g, '逐词元碎片化风暴', 1610, 274, 22, rDim, P.coral);
  // 48 scattered coral token fragments + jagged random-access lines.
  const FX = 1430, FY = 310, FW = 360, FH = 170;
  g.rect([FX, FY, FW, FH], P.coral, 1.5, .6*rDim, true, true);
  for (let i = 0; i < 48; i++) {
    const ux = hash(i*13+1, 2), uy = hash(i*17+3, 5);
    const dx = FX+16+ux*(FW-32), dy = FY+16+uy*(FH-32);
    g.dot(dx, dy, 4.2, P.coral, rDim*(.55+.45*Math.sin(f*.12+i)), false, 6);
    if (i > 0 && i%6 === 0) {
      const px0 = FX+16+hash((i-1)*13+1, 2)*(FW-32), py0 = FY+16+hash((i-1)*17+3, 5)*(FH-32);
      g.line([px0, py0, dx, dy], P.coral, 1, .35*rDim, false, false, true);
    }
  }
  const fragA = on(b, 'frag', 30)*rDim;
  cross(g, 1444, 526, 11, P.coral, fragA);
  ink(g, '16× Larger Candidate Pool', 1470, 526, 22, fragA, P.coral, 'left');
  cross(g, 1444, 570, 11, P.coral, fragA);
  ink(g, 'Wider Index Bit-Width', 1470, 570, 22, fragA, P.coral, 'left');
  cross(g, 1444, 614, 11, P.coral, fragA);
  ink(g, 'Random I/O Thrashing · 随机访存', 1470, 614, 22, fragA, P.coral, 'left');

  // Center hero theater (x = 540..1360): B_k = 16 Sweet Spot!
  const cA = Math.max(base*.4, on(b, 'at16', 36));
  const CX = 560, CW = 780;
  // 1) Candidate pool shrink bar: 1M → 16× smaller (65,536) via Part-3 zoomRibbon.
  const shT = ramp(f, at(b, 'shrinks'), 85);
  const shA = on(b, 'retain', 30);
  ink(g, 'Candidate Pool Shrinkage · 候选池缩小 16×', CX+CW/2, 238, 26, shA, P.white);
  intervals(g, [CX, 270, CW, 36], 32, shA*dimTo(1-shT*.6, .4), {c1:P.coral, c2:P.orange, base:.5});
  const smW = mix(CW, CW*.26, shT);
  const smX = CX+(CW-smW)/2;
  g.zoomRibbon([CX, CX+CW, 306], [smX, smX+smW, 368], P.green, {
    fill2:P.cyan, line:P.green, st:1.6, a:.65*on(b, 'shrinks', 30), fillAlpha:.16, t:on(b, 'shrinks', 45),
  });
  g.gradRect([smX, 368, smW, 44], P.cyan, P.green, {a:on(b, 'shrinks', 30), line:P.white, st:1.6, glow:14});
  tex(g, `16\\times\\;\\text{Smaller}`, CX+CW/2, 390, 28, {a:on(b, 'x16', 20), color:P.bg});
  ink(g, 'Compact TopK Bit-Width · 压缩百万上下文排序位宽', CX+CW/2, 448, 22, on(b, 'bits', 30), P.gold);

  // 2) Contiguous 16-token memory segment aligning 1:1 with HBM burst & 4 KiB SSD Page!
  const memA = on(b, 'contiguous', 36);
  const segX = 640, segY = 516, segW = 620, segH = 54;
  intervals(g, [segX, segY, segW, segH], 16, Math.max(cA*.35, memA), {
    c1:P.cyan, c2:P.green, hi1:P.cyan, hi2:P.green, base:.85, glow:12*memA,
  });
  ink(g, 'Contiguous 16-Token Segment · 工整连续字节切片', 950, segY-26, 24, memA, P.lightCyan);

  // Two S-ribbons down to HBM Burst (left) and 4 KiB SSD Page (right).
  const hbmA = on(b, 'hbm', 36), ssdA = on(b, 'ssd', 36);
  g.zoomRibbon([segX, segX+segW/2-12, segY+segH], [580, 910, 690], P.cyan, {
    fill2:P.blue, line:P.cyan, st:1.5, a:.6*hbmA, fillAlpha:.15, t:hbmA,
  });
  g.gradRect([580, 690, 330, 56], P.blue, P.cyan, {a:hbmA*.9, line:P.white, st:1.5, glow:10});
  ink(g, 'HBM Burst Transfer', 745, 718, 24, hbmA, P.bg, 'center', 'anchor', 700);
  ink(g, '连续突发传输', 745, 774, 22, hbmA, P.cyan);

  g.zoomRibbon([segX+segW/2+12, segX+segW, segY+segH], [990, 1320, 690], P.green, {
    fill2:P.cyan, line:P.green, st:1.5, a:.6*ssdA, fillAlpha:.15, t:ssdA,
  });
  g.gradRect([990, 690, 330, 56], P.green, P.cyan, {a:ssdA*.9, line:P.white, st:1.5, glow:12});
  ink(g, '4 KiB SSD Page', 1155, 718, 24, ssdA, P.bg, 'center', 'anchor', 700);
  ink(g, '单页物理对齐', 1155, 774, 22, ssdA, P.green);

  check(g, 710, 842, 22, P.gold, on(b, 'byte', 30));
  ink(g, 'Byte-Exact Alignment · 第四幕精确计算字节账', 742, 842, 24, on(b, 'byte', 30), P.gold, 'left');
}
