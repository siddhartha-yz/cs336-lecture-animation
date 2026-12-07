// Act 2.6–2.7: Fine-grained block-sparse attention (Eq 2, 8× finer area conservation) and why B_k = 16 beats B_k = 1.
import {
  Clock, Stage, P, at, braceH, check, clamp, col, cross, crossDot, dimTo, glideRect, gradBox,
  gradStrip, hash, ink, mix, on, ramp, tex, texW, vAi, vBk, vHq, vK, type Bounds,
} from './kit';

// ── 2.6 · Fine-Grained Block Sparsity (Eq 2: 8× Finer, Same 2,048 Area) ─────
const SIGNALS = [3, 9, 14, 19, 24, 30, 35, 41, 46, 51, 56, 61];
const COARSE_PICK = [2, 7, 11];

export function blockSparse(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  g.camera(mix(1, 1.02, ramp(f, at(b, 'decoupling'), 750)), 0, 0, [960, 460]);

  const X0 = 160, W = 1600, CW16 = W/16, CW64 = W/64;
  const fineOn = on(b, 'bk16', 42);
  const topDim = dimTo(1-fineOn*.65, .30);

  // Top centered floating Eq 2 directly on pure black (NO slide title bar!).
  const eq2 = `${vAi} = \\bigcup_{b\\in\\operatorname{TopK}(i,\\,${vK})} \\mathcal{B}_{b}`;
  tex(g, eq2, 960, 86, 38, {a:Math.max(base*.85, on(b, 'eq2', 20)), write:Math.max(clamp(f/45), on(b, 'eq2', 48))});
  ink(g, 'Eq 2', 1760, 86, 18, .40*on(b, 'eq2', 30), P.gloss, 'right', 'source');

  // Upper track: MSA v1 coarse blocks (B_k = 128, k = 16).
  const Y1 = 204, H1 = 56;
  const origA = Math.max(base*.55, on(b, 'original', 30))*topDim;
  const b128A = on(b, 'b128', 30)*topDim;
  gradStrip(g, [X0, Y1, W, H1], 16, origA, {
    c1:P.blue, c2:P.lightCyan, hi1:P.coral, hi2:P.orange, baseAlpha:.26, hiAlpha:.88,
    lit:i => COARSE_PICK.includes(i) ? on(b, 'bulky', 36) : 0, edge:P.white, main:true,
  });
  // Dispersed gold signal needles along the context strip.
  SIGNALS.forEach((s, idx) => {
    const sx = X0+(s+.5)*CW64;
    const hit = COARSE_PICK.includes(Math.floor(s/4));
    const na = Math.max(base*.45, on(b, 'original', 30))*ramp(f, 10+idx*3, 24)*topDim;
    g.line([sx, Y1-14, sx, Y1+H1+6], P.gold, 2.2, na*(hit ? 1 : .82));
    g.dot(sx, Y1-16, 4, P.gold, na);
  });
  ink(g, 'MSA v1 粗块', X0, Y1-34, 22, origA, P.coral, 'left');
  tex(g, `${vBk} = 128,\\; ${vK} = 16`, X0+W, Y1-34, 28, {align:'right', a:b128A, write:on(b, 'b128', 40)});
  ink(g, '巨块包含大量无关词元', X0+W/2, Y1+H1+26, 20, on(b, 'bulky', 30)*topDim, P.coral);

  // Center bridge: luminous area-conservation zoomRibbon slicing 1 bulky block → 8 fine blocks!
  const Y2 = 548, H2 = 56;
  const decA = on(b, 'sharedkv', 30);
  const zm = on(b, 'bk16', 48);
  g.zoomRibbon([X0+7*CW16, X0+8*CW16, Y1+H1+2], [X0+26*CW64, X0+34*CW64, Y2-2], P.cyan, {
    fill2:P.green, line:P.lightCyan, st:1.5, a:.72*zm, fillAlpha:.18, t:ramp(f, at(b, 'bk16'), 55), main:false,
  });

  // Left of ribbon: Shared-KV compute density decoupling (floating cleanly on pure black).
  const q128A = on(b, 'q128', 18);
  const q128W = texW(`H_{q} = 128`, 38);
  tex(g, `${vHq} = 128`, 380, 392, 38, {a:q128A, write:on(b, 'q128', 40)});
  ink(g, '算力与块长解耦', 380, 444, 22, Math.max(decA, on(b, 'indep', 30)), P.gloss);

  // Right of ribbon: Exact 2,048-token area conservation identity with gliding Manim frame!
  const budA = on(b, 'budget', 18);
  const budTex = `16 \\times 128 = 128 \\times 16 = ${col(P.gold, '2{,}048')}`;
  const budW = texW(`16 \\times 128 = 128 \\times 16 = 2{,}048`, 36);
  tex(g, budTex, 1440, 404, 36, {a:budA, write:on(b, 'budget', 48)});
  const qBox:Bounds = [380-q128W/2-16, 364, q128W+32, 56];
  const budBox:Bounds = [1440-budW/2-18, 374, budW+36, 60];
  glideRect(g, qBox, budBox, on(b, 'budget', 44), P.gold, Math.max(q128A*.75, on(b, 'x8', 30)*.9), 1.5);
  ink(g, '完全相同 2,048 词元预算', 1440, 460, 20, budA, P.gloss);

  // Lower track: MSA2 fine-grained blocks (B_k = 16, k = 128) with luminous spotlight contrast!
  const k128A = on(b, 'k128', 30);
  gradStrip(g, [X0, Y2, W, H2], 64, Math.max(base*.25, fineOn), {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, baseAlpha:.22, hiAlpha:.92,
    lit:i => {
      const idx = SIGNALS.indexOf(i);
      return idx < 0 ? 0 : ramp(f, at(b, 'bk16')+10*idx, 28);
    }, edge:P.white, main:true,
  });
  // Crisp gold dots locking onto every dispersed signal!
  SIGNALS.forEach((s, idx) => {
    const sx = X0+(s+.5)*CW64;
    const hitA = ramp(f, at(b, 'capture')+8*idx, 24);
    g.dot(sx, Y2+H2/2, 5, P.gold, hitA);
  });
  // Crisp Manim curly brace proving 8 fine blocks = 1 bulky block (8 × 16 = 128)!
  braceH(g, X0+26*CW64, X0+34*CW64, Y2+H2+8, 1, P.lightCyan, zm*.9, 14);
  tex(g, `8 \\times 16 = 128`, X0+30*CW64, Y2+H2+48, 22, {a:zm, color:P.lightCyan});

  ink(g, 'MSA2 细粒度稀疏块', X0, Y2+H2+34, 22, fineOn, P.green, 'left');
  tex(g, `${vBk} = 16,\\; ${vK} = 128`, X0+W, Y2+H2+36, 32, {
    align:'right', a:k128A, write:on(b, 'k128', 44),
  });

  // Bottom focal takeaway floating cleanly on pure black.
  const x8A = on(b, 'x8', 18);
  tex(g, `8\\times`, 660, 766, 62, {a:x8A, write:on(b, 'x8', 42), color:P.gold});
  ink(g, '选择粒度细化 8×', 760, 750, 26, on(b, 'gran', 30), P.white, 'left');
  ink(g, '精准捞起离散线索', 760, 790, 20, on(b, 'dispersed', 30), P.green, 'left');
}

// ── 2.7 · Why B_k = 16 Beats B_k = 1 (Clean Hardware Alignment) ─────────────
export function granularity(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);

  // Top granularity spectrum hairline: B_k = 128 ← B_k = 16 (sweet spot) → B_k = 1.
  const RX0 = 260, RX1 = 1660, RY = 126;
  const x128 = RX0, x16 = 960, x1 = RX1;
  g.line([RX0, RY, RX1, RY], P.axis, 1.8, base, false, true);
  const at16 = on(b, 'at16', 36);
  // Luminous cyan→green bracket around the B_k = 16 sweet spot.
  gradBox(g, [x16-120, RY-5, 240, 10], P.cyan, P.green, .86*at16, {dir:'x', fillAlpha:.90, edge:P.white, st:.9, main:false});
  ([[x128, '128', P.gloss], [x16, '16', P.gold], [x1, '1', P.coral]] as const).forEach(([x, s, c]) => {
    g.line([x, RY-12, x, RY+12], c, 2, base);
    tex(g, `${vBk} = ${s}`, x, RY-36, s === '16' ? 34 : 26, {a:base, color:c});
  });
  // Sliding pointer: probes right to B_k = 1, then locks cleanly at B_k = 16 using smooth dual-layer crossDot!
  const go1 = ramp(f, at(b, 'token'), 90), back16 = ramp(f, at(b, 'stops'), 75);
  const px = mix(mix(x16, x1, go1), x16, back16);
  crossDot(g, px, RY, 9, P.coral, P.green, back16, base, true);
  g.dot(px, RY, 3.5, P.white, base);

  // Left zone (x = 140..420, dims to 0.24): B_k = 128 coarse block.
  const lDim = base*dimTo(1-at16, .24);
  ink(g, '粗粒度', 280, 244, 22, lDim, P.gloss);
  gradBox(g, [146, 284, 268, 66], P.blue, P.lightCyan, lDim, {dir:'x', fillAlpha:.54, edge:P.white, st:1.25, main:true});
  ink(g, '128 Tokens', 280, 317, 22, lDim, P.white);

  // Right zone (x = 1450..1780): B_k = 1 token-level fragmentation storm (no solid card box!).
  const rA = on(b, 'bk1', 36);
  const rDim = rA*dimTo(1-on(b, 'retain', 40), .24);
  ink(g, '逐词元碎片化', 1615, 244, 22, rDim, P.coral);
  const FX = 1456, FY = 284, FW = 318, FH = 164;
  g.rect([FX, FY, FW, FH], P.coral, 1.2, .5*rDim, true, true);
  for (let i = 0; i < 44; i++) {
    const ux = hash(i*13+1, 2), uy = hash(i*17+3, 5);
    const dx = FX+16+ux*(FW-32), dy = FY+16+uy*(FH-32);
    g.dot(dx, dy, 3.6, P.coral, rDim*(.55+.45*Math.sin(f*.10+i)));
    if (i > 0 && i%6 === 0) {
      const px0 = FX+16+hash((i-1)*13+1, 2)*(FW-32), py0 = FY+16+hash((i-1)*17+3, 5)*(FH-32);
      g.line([px0, py0, dx, dy], P.coral, 1, .36*rDim, false, false, true);
    }
  }
  const fragA = on(b, 'frag', 30)*rDim;
  cross(g, 1468, 500, 9, P.coral, fragA);
  ink(g, '16× Candidate Pool', 1492, 500, 20, fragA, P.coral, 'left');
  cross(g, 1468, 542, 9, P.coral, fragA);
  ink(g, 'Wide Index Bits', 1492, 542, 20, fragA, P.coral, 'left');
  cross(g, 1468, 584, 9, P.coral, fragA);
  ink(g, '随机访存 (Random I/O)', 1492, 584, 20, fragA, P.coral, 'left');

  // Center hero (x = 550..1350): B_k = 16 Sweet Spot!
  const cA = Math.max(base*.42, on(b, 'at16', 36));
  const CX = 570, CW = 760;

  // 1) Candidate pool physically collapsing 16× narrower (luminous gradients, zero glow).
  const shT = ramp(f, at(b, 'shrinks'), 85);
  const shA = on(b, 'retain', 30);
  if (shA > .005) {
    ink(g, '候选池缩小 16×', CX+CW/2, 240, 24, shA, P.white);
    gradStrip(g, [CX, 272, CW, 34], 32, shA*dimTo(1-shT*.65, .28), {
      c1:P.coral, c2:P.orange, hi1:P.coral, hi2:P.orange, baseAlpha:.56, edge:P.white, main:true,
    });
    const smW = mix(CW, CW*.24, shT);
    const smX = CX+(CW-smW)/2;
    const shrOn = on(b, 'shrinks', 30);
    g.zoomRibbon([CX, CX+CW, 308], [smX, smX+smW, 368], P.green, {
      fill2:P.cyan, line:P.green, st:1.3, a:.58*shrOn, fillAlpha:.18, t:on(b, 'shrinks', 45), main:false,
    });
    gradBox(g, [smX, 368, smW, 42], P.cyan, P.green, shrOn, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    tex(g, `16\\times\\;\\text{Smaller}`, CX+CW/2, 389, 26, {a:on(b, 'x16', 20), color:P.bg});
    ink(g, '压缩 TopK 排序位宽', CX+CW/2, 444, 20, on(b, 'bits', 30), P.gold);
  }

  // 2) Contiguous 16-token luminous memory segment aligning 1:1 with HBM burst & 4 KiB SSD Page!
  const memA = on(b, 'contiguous', 36);
  const segX = 640, segY = 514, segW = 620, segH = 52;
  gradStrip(g, [segX, segY, segW, segH], 16, Math.max(cA*.35, memA), {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, baseAlpha:.88, edge:P.white, main:true,
  });
  ink(g, '工整连续 16 词元切片', 950, segY-26, 22, memA, P.lightCyan);

  // Clean braces & arrows down to HBM Burst (left) and 4 KiB SSD Page (right) — luminous gradient slabs!
  const hbmA = on(b, 'hbm', 36), ssdA = on(b, 'ssd', 36), byteA = on(b, 'byte', 30);
  if (hbmA > .005) {
    braceH(g, segX, segX+segW/2-12, segY+segH+8, 1, P.cyan, hbmA, 16);
    g.line([segX+segW*.25-6, segY+segH+26, 745, 678], P.cyan, 1.8, hbmA, true);
    gradBox(g, [588, 686, 314, 52], P.blue, P.lightCyan, hbmA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    ink(g, 'HBM Burst Transfer', 745, 712, 22, hbmA, P.bg, 'center', 'anchor', 700);
    ink(g, '连续突发传输', 745, 764, 20, hbmA, P.cyan);
  }
  if (ssdA > .005) {
    braceH(g, segX+segW/2+12, segX+segW, segY+segH+8, 1, P.green, ssdA, 16);
    g.line([segX+segW*.75+6, segY+segH+26, 1155, 678], P.green, 1.8, ssdA, true);
    gradBox(g, [998, 686, 314, 52], P.cyan, P.green, ssdA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    ink(g, '4 KiB SSD Page', 1155, 712, 22, ssdA, P.bg, 'center', 'anchor', 700);
    ink(g, '单页物理对齐', 1155, 764, 20, ssdA, P.green);
  }
  // Smooth gliding Manim SurroundingRectangle: HBM Burst → 4 KiB SSD Page → Unified Pair!
  if (hbmA > .005) {
    const hBox:Bounds = [582, 680, 326, 64];
    const sBox:Bounds = [992, 680, 326, 64];
    const bBox:Bounds = [582, 680, 736, 64];
    const hsMid:Bounds = [mix(hBox[0], sBox[0], ssdA), 680, 326, 64];
    glideRect(g, hsMid, bBox, byteA, P.gold, hbmA*.85, 1.6);
  }

  // Bottom byte-exact alignment summary.
  check(g, 760, 834, 20, P.gold, byteA);
  ink(g, '字节精确对齐 (HBM + SSD)', 790, 834, 24, byteA, P.gold, 'left');
}
