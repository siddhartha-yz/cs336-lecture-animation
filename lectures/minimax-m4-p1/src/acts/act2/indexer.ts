// Act 2.8–2.10: Eq 3 128→16→1 multi-head indexer, Eq 4 4× key compression, Eq 5 exp-free scoring & KL alignment.
import {
  Clock, Stage, P, at, check, clamp, col, dimTo, hPath, hRibbon, hash, ink, intervals, mix, on,
  ramp, stream, tex, texW, vAi, vDI, vDR, vHI, vHq, vKI, vKbar, vQhat, type XY,
} from './kit';

// ── 2.8 (SCREENSHOT #3: Eq 3 INDEXER) ───────────────────────────────────────
export function indexHeads(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  g.camera(mix(1, 1.02, ramp(f, at(b, 'eq3'), 900)), 0, 0, [960, 500]);

  // Top hero: Eq 3 colour-linked LaTeX Write.
  const eqA = on(b, 'eq3', 16);
  const qEq = `[\\,${col(P.purple, 'q^{I}_{(1,i)}')};\\,\\dots;\\,${col(P.purple, 'q^{I}_{(16,i)}')}\\,] = ${col(P.orange, '\\operatorname{RoPE}')}(\\operatorname{Norm}(W^{IQ} x^{I}_{i}))`;
  const kEq = `${col(P.lightCyan, 'k^{I}_{j}')} = ${col(P.orange, '\\operatorname{RoPE}')}(\\operatorname{Norm}(W^{IK} x^{I}_{j}))`;
  ink(g, 'Eq 3 · Compressed Multi-Head Indexer · 压缩多头索引器', 110, 74, 26, Math.max(base*.85, on(b, 'index', 30)), P.white, 'left');
  g.data([86, 118, 6, 134], P.purple, Math.max(base*.35, eqA), 10);
  tex(g, qEq, 110, 146, 38, {align:'left', a:Math.max(base*.0, eqA), write:on(b, 'eq3', 52), glow:8*on(b, 'h16', 30)});
  tex(g, kEq, 110, 224, 38, {align:'left', a:on(b, 'single', 16), write:on(b, 'single', 46), glow:8*on(b, 'd128', 30)});

  // Right-top parameter telemetry strip (H_I = 16, d_I = 128, d_R = 64, A_i).
  const pY = 148;
  tex(g, `${vHI} = 16`, 1440, pY, 34, {align:'left', a:on(b, 'h16', 16), write:on(b, 'h16', 36), glow:8});
  tex(g, `${vDI} = 128`, 1630, pY, 34, {align:'left', a:on(b, 'd128', 16), write:on(b, 'd128', 36), glow:8});
  tex(g, `${vDR} = 64\\;(\\text{RoPE})`, 1440, 224, 30, {align:'left', a:on(b, 'd64', 16), write:on(b, 'd64', 36), color:P.orange});
  tex(g, `${vAi}`, 1768, 74, 34, {align:'right', a:on(b, 'set', 16), write:on(b, 'set', 36), glow:8});
  ink(g, 'Shared Block Set · 共享选块集合', 1710, 74, 22, on(b, 'set', 24), P.gold, 'right');

  // Main architectural showcase: 128 Main Query Heads → 16 Index Query Heads (8:1) → 1 Index Key Head.
  const Y0 = 336, Y1 = 758, H = Y1-Y0;
  const MX = 120, MW = 170;
  const IX = 790, IW = 170;
  const KX = 1460, KW = 300, KY = 468, KH = 188;

  const q128A = Math.max(base*.55, on(b, 'q128', 36));
  const h16A = Math.max(base*.3, on(b, 'h16', 36));
  const k1A = Math.max(base*.25, on(b, 'single', 36));
  const mapA = on(b, 'map', 40);
  const FOCUS = 5; // Highlight bundle #5 (8 Main heads → 1 Index head) cleanly!

  // Column 1: 128 Main Branch Query Heads in 16 groups of 8.
  ink(g, 'Main Query Heads', MX+MW/2, Y0-30, 22, q128A, P.cyan);
  tex(g, `${vHq} = 128`, MX+MW/2, Y1+34, 30, {a:q128A});
  for (let i = 0; i < 16; i++) {
    const gy = Y0+i*(H/16), gh = H/16-4;
    const isHot = i === FOCUS && mapA > .05;
    const dim = mapA > .05 ? (isHot ? 1 : mix(1, .34, mapA)) : 1;
    g.gradRect([MX, gy, MW, gh], i%2 === 0 ? P.cyan : P.blue, P.green, {
      a:q128A*dim*.85, line:isHot ? P.gold : P.white, st:isHot ? 2 : .8, glow:isHot ? 12 : 0,
    });
    // 8 subtle sub-ticks inside each bundle showing the 8 heads.
    if (isHot) {
      for (let t = 1; t < 8; t++) g.line([MX+t*(MW/8), gy, MX+t*(MW/8), gy+gh], P.bg, 1, .6*mapA);
    }
  }

  // S-shaped horizontal Bézier fan-in ribbons: 128 (16×8) → 16 Index Heads!
  for (let i = 0; i < 16; i++) {
    const y0a = Y0+i*(H/16)+2, y0b = y0a+H/16-6;
    const iy = Y0+(i+.5)*(H/16);
    const isHot = i === FOCUS && mapA > .05;
    const dim = mapA > .05 ? (isHot ? 1 : mix(1, .20, mapA)) : .75;
    const t = ramp(f, at(b, 'share')+i*5, 42);
    hRibbon(g, MX+MW, [y0a, y0b], IX, [iy-8, iy+8], isHot ? P.gold : P.purple, {
      fill2:P.cyan, a:Math.max(base*.2, h16A)*dim, fillAlpha:isHot ? .36 : .14,
      line:isHot ? P.gold : P.lightCyan, st:isHot ? 2 : .9, t:Math.max(base*.35, t), glow:isHot ? 12 : 0,
    });
    if (isHot || i%4 === 0) {
      const p = hPath([MX+MW, (y0a+y0b)/2], [IX, iy], 24);
      stream(g, f, at(b, 'h16')+i*7, p, 84, 1, isHot ? P.gold : P.cyan, h16A*dim, isHot ? 6.5 : 4.5);
    }
  }
  if (mapA > .05) {
    const fy = Y0+(FOCUS+.5)*(H/16);
    ink(g, '8 : 1 Group · 每 8 头一组', (MX+MW+IX)/2, fy-30, 24, on(b, 'eight', 30), P.gold);
  }

  // Column 2: 16 Index Query Heads (H_I = 16).
  ink(g, 'Index Query Heads', IX+IW/2, Y0-30, 22, h16A, P.purple);
  tex(g, `${vHI} = 16`, IX+IW/2, Y1+34, 30, {a:h16A});
  for (let i = 0; i < 16; i++) {
    const gy = Y0+i*(H/16)+2, gh = H/16-6;
    const isHot = i === FOCUS && mapA > .05;
    const dim = mapA > .05 ? (isHot ? 1 : mix(1, .35, mapA)) : 1;
    g.gradRect([IX, gy, IW, gh], P.purple, P.magenta, {
      a:h16A*dim*.9, line:isHot ? P.gold : P.white, st:isHot ? 2 : 1, glow:isHot ? 14 : 4,
    });
  }

  // 16 → 1 luminous S-curves sweeping into the Single Index Key Head!
  for (let i = 0; i < 16; i++) {
    const iy = Y0+(i+.5)*(H/16);
    const ky = mix(KY+14, KY+KH-14, i/15);
    const isHot = i === FOCUS && mapA > .05;
    const t = ramp(f, at(b, 'single')+i*4, 42);
    g.bezier([IX+IW, iy], [1160, iy], [1260, ky], [KX-6, ky], isHot ? P.gold : P.lightCyan, {
      st:isHot ? 2.8 : 1.5, a:k1A*(isHot ? 1 : .52), t:Math.max(base*.25, t), glow:isHot ? 12 : 4,
    });
    if (i%3 === 0 || isHot) {
      const p = hPath([IX+IW, iy], [KX-6, ky], 24);
      stream(g, f, at(b, 'single')+i*9, p, 90, 1, isHot ? P.gold : P.lightCyan, k1A, isHot ? 6 : 4.5);
    }
  }

  // Column 3: Single Index Key Head (d_I = 128, split into 64 RoPE + 64 Non-RoPE).
  const ropeA = on(b, 'rope', 30);
  ink(g, '1 Index Key Head · 唯一索引键头', KX+KW/2, KY-34, 24, k1A, P.lightCyan);
  g.gradRect([KX, KY, KW, KH], P.lightCyan, P.blue, {a:k1A*.35, line:P.lightCyan, st:2, glow:12});
  // Left half: d_R = 64 RoPE (orange glow); Right half: 64 Non-RoPE (cyan).
  g.gradRect([KX+10, KY+54, KW/2-14, KH-70], P.orange, P.gold, {a:k1A*mix(.35, .88, ropeA), line:P.white, st:1.2, glow:10*ropeA});
  g.gradRect([KX+KW/2+4, KY+54, KW/2-14, KH-70], P.blue, P.lightCyan, {a:k1A*.85, line:P.white, st:1.2});
  tex(g, 'd_{R}=64', KX+KW*.25, KY+54+(KH-70)/2, 24, {a:k1A*mix(.5, 1, ropeA), color:P.bg});
  tex(g, '64\\;\\text{No-RoPE}', KX+KW*.75, KY+54+(KH-70)/2, 20, {a:k1A, color:P.bg});
  ink(g, 'Per-Head Norm + RoPE', KX+KW/2, KY+28, 20, on(b, 'norm', 30), P.white);
  tex(g, `${vDI} = 128`, KX+KW/2, KY+KH+34, 30, {a:on(b, 'd128', 24)});

  // Bottom synthesis caption.
  ink(g, 'Lightweight Indexing · Diverse Retrieval Coverage · 轻量高效与多元检索兼得', 960, 856, 24, on(b, 'balancing', 30), P.green);
}

// ── 2.9 ─────────────────────────────────────────────────────────────────────
const POOL_W = [
  [.15, .52, .23, .10],
  [.08, .18, .61, .13],
  [.44, .31, .14, .11],
  [.12, .22, .19, .47],
];

export function poolKeys(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  const X0 = 160, W = 1600, CW = W/16;

  // Header & quadratic warning fading into Eq 4 cure.
  ink(g, '4× Index Key-Sequence Compression · 4× 索引键序列压缩', X0, 74, 30, Math.max(base*.85, on(b, 'eq4', 30)), P.white, 'left');
  ink(g, '1M Raw Keys → Quadratic Scan', X0+W, 74, 24, on(b, 'million', 30)*dimTo(1-on(b, 'cuts', 40), .35), P.coral, 'right');

  // Top Part-3 bar: 16 raw index keys in one 16-token block, grouped into 4 document-aligned windows W_1..W_4.
  const Y0 = 148, H0 = 56;
  const winA = on(b, 'window', 36);
  const softA = on(b, 'softmax', 36);
  const sweep = ramp(f, at(b, 'learned'), 120);
  intervals(g, [X0, Y0, W, H0], 16, Math.max(base*.55, on(b, 'keyseq', 30)), {
    c1:P.blue, c2:P.lightCyan, hi1:P.gold, hi2:P.orange, base:.42,
    lit:i => {
      const wi = Math.floor(i/4), j = i%4;
      const wVal = POOL_W[wi][j];
      return softA*wVal*1.35;
    }, glow:10,
  });
  // Inside each cell, show softmax weight proportional fill bar on softmax cue!
  if (softA > .02) {
    for (let wi = 0; wi < 4; wi++) {
      for (let j = 0; j < 4; j++) {
        const idx = wi*4+j, wv = POOL_W[wi][j];
        const bh = (H0-8)*wv*softA;
        g.data([X0+idx*CW+6, Y0+H0-4-bh, CW-12, Math.max(2, bh)], P.gold, .9*softA);
      }
    }
  }
  // 4 window brackets W_1..W_4.
  for (let wi = 0; wi < 4; wi++) {
    const wx0 = X0+wi*4*CW+3, wx1 = X0+(wi+1)*4*CW-3;
    g.rect([wx0, Y0-4, wx1-wx0, H0+8], P.gold, 2, winA, true);
    tex(g, `W_{${wi+1}}`, (wx0+wx1)/2, Y0-28, 26, {a:winA, color:P.gold});
  }
  // Sweeping learned query beam q_hat scanning the 4 windows.
  if (sweep > 0 && sweep < 1) {
    const qx = X0+W*sweep;
    g.line([qx, Y0-12, qx, Y0+H0+18], P.gold, 3.5, clamp(5*sweep)*clamp(5*(1-sweep)), false, false, false, 14);
  }
  tex(g, `${vQhat} \\in \\mathbb{R}^{128}`, X0+W/2, Y0+H0+34, 30, {
    a:on(b, 'qhat', 16), write:on(b, 'qhat', 36), glow:10,
  });

  // 4 Part-3 S-shaped zoomRibbons collapsing 4 raw keys → 1 glowing emerald representative key!
  const Y1 = 368, H1 = 56, RW = 220;
  const poolA = on(b, 'pooled', 40);
  const repA = on(b, 'rep', 36);
  for (let wi = 0; wi < 4; wi++) {
    const wx0 = X0+wi*4*CW+6, wx1 = X0+(wi+1)*4*CW-6;
    const cx = (wx0+wx1)/2;
    const t = ramp(f, at(b, 'pooled')+14*wi, 46);
    g.zoomRibbon([wx0, wx1, Y0+H0], [cx-RW/2, cx+RW/2, Y1], P.green, {
      fill2:P.lightCyan, line:P.green, st:1.6, a:.62*poolA, fillAlpha:.16, t, glow:6,
    });
    g.gradRect([cx-RW/2, Y1, RW, H1], P.cyan, P.green, {
      a:Math.max(base*.25, repA)*t, line:P.white, st:1.6, glow:12*repA,
    });
    tex(g, `\\bar{k}^{I}_{W_{${wi+1}}}`, cx, Y1+H1/2, 28, {a:repA*t, color:P.bg});
  }
  ink(g, '4 Compressed Keys per 16-Token Block · 每 16 词元块仅留 4 压缩键', 960, Y1+H1+32, 24,
    on(b, 'leaving', 30), P.green);

  // Lower-Left: Eq 4 colour-linked LaTeX Write.
  const EX = 160;
  const eq4A = on(b, 'eq4', 16);
  g.data([EX-24, 526, 6, 178], P.gold, Math.max(base*.3, eq4A), 8);
  ink(g, 'Eq 4 · Learned Softmax Key Pooling', EX, 514, 24, eq4A, P.gloss, 'left');
  tex(g, `w_{j} = \\operatorname{softmax}_{j\\in W}\\!\\left(${vQhat}^{\\top} ${vKI}\\right)`, EX, 574, 38, {
    align:'left', a:on(b, 'softmax', 16), write:on(b, 'softmax', 48), glow:8*on(b, 'qhat', 30),
  });
  tex(g, `${vKbar} = \\sum_{j\\in W} w_{j}\\,${vKI}`, EX, 686, 44, {
    align:'left', a:on(b, 'rep', 16), write:on(b, 'rep', 48), glow:10*on(b, 'x4', 30),
  });

  // Lower-Right: Twin 4× Compression Bars (Indexer Compute ÷ 4 & Index Cache ÷ 4).
  const RX = 1090, BW = 540;
  const cutA = on(b, 'cuts', 30), cT = ramp(f, at(b, 'compute'), 75), sT = ramp(f, at(b, 'storage'), 75);
  const drawBar = (y:number, label:string, t:number, color:string) => {
    const wNow = mix(BW, BW/4, t);
    ink(g, label, RX, y-26, 22, cutA, P.white, 'left');
    g.rect([RX, y, BW, 34], P.axis, 1.5, cutA, true);
    g.gradRect([RX+2, y+2, wNow-4, 30], color, P.green, {a:cutA, line:P.white, st:0, glow:10*t});
    tex(g, `4\\times\\;\\text{Cut}`, RX+BW/4+28, y+17, 30, {align:'left', a:on(b, 'x4', 20)*t, color:P.gold, glow:8});
  };
  drawBar(560, 'Indexer Compute · 索引器算力', cT, P.cyan);
  drawBar(668, 'Index Key Cache · 索引键缓存', sT, P.purple);

  // Bottom safeguard: Main Branch KV stays 100% uncompressed!
  const mainA = on(b, 'main', 30);
  check(g, 520, 822, 24, P.green, mainA);
  ink(g, 'Main Branch KV = 100% Uncompressed · 主干仍读完全无损原始键值', 554, 822, 26, mainA, P.green, 'left');
}

// ── 2.10 ────────────────────────────────────────────────────────────────────
export function scoreBlocks(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  const trA = on(b, 'training', 36);
  const leftDim = dimTo(1-trA*.55, .44);

  // Left half (x = 96..1010): Eq 5 Exp-Free Inference Scoring.
  const LX = 104;
  ink(g, 'Inference · Exp-Free Block Scoring (Eq 5)', LX, 62, 26, Math.max(base*.85, on(b, 'eq5', 30))*leftDim, P.white, 'left');
  const eq5 = `S_{i,b} = \\max_{h\\in[1,${vHI}]}\\; \\max_{W\\in\\mathcal{B}_{b}} \\frac{${col(P.purple, 'q^{I}_{(h,i)}')}^{\\top} ${vKbar}}{\\sqrt{${vDI}}}`;
  tex(g, eq5, LX, 146, 30, {
    align:'left', a:Math.max(base*.0, on(b, 'eq5', 16))*leftDim, write:on(b, 'eq5', 52), glow:8*on(b, 'max', 30)*leftDim,
  });

  // 16 Heads × 4 Compressed Windows Dot-Product Heat-Grid.
  const GX = 136, GY = 266, GW = 420, GH = 236;
  const cols = 4, rows = 8; // 8 paired rows = 16 index heads, 4 compressed windows.
  const cw = GW/cols, rh = GH/rows;
  const gridA = Math.max(base*.5, on(b, 'scores', 30))*leftDim;
  const maxA = on(b, 'max', 36)*leftDim;
  const PEAK_R = 2, PEAK_C = 2;
  g.rect([GX, GY, GW, GH], P.lightCyan, 1.5, gridA, true);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const peak = r === PEAK_R && c === PEAK_C;
      const v = peak ? 1 : .18+.48*hash(r*11+c*7, 3);
      const cellA = gridA*(peak ? mix(.5, 1, maxA) : v*mix(1, .45, maxA));
      g.data([GX+c*cw+3, GY+r*rh+3, cw-6, rh-6], peak ? P.gold : P.purple, cellA, peak ? 14*maxA : 0);
    }
  }
  ink(g, '16 Index Heads · 16 索引头', GX+GW/2, GY+GH+28, 20, on(b, 'h16', 30)*leftDim, P.purple);
  ink(g, '4 Compressed Windows · 4 压缩窗', GX+GW/2, GY-22, 20, on(b, 'four', 30)*leftDim, P.lightCyan);

  // Max reduction arrow from peak cell → Block Score S_{i,b} → TopK selector strip!
  const px = GX+(PEAK_C+.5)*cw, py = GY+(PEAK_R+.5)*rh;
  const sx = 760, sy = 374;
  g.bezier([px+cw/2, py], [640, py], [650, sy], [sx-62, sy], P.gold, {
    st:3, a:maxA, t:ramp(f, at(b, 'max'), 44), arrow:true, glow:12, main:true,
  });
  ink(g, 'max', 650, py-24, 24, maxA, P.gold);
  g.gradRect([sx-56, sy-44, 184, 88], P.gold, P.orange, {a:maxA*.92, line:P.white, st:1.8, glow:14});
  tex(g, 'S_{i,b}', sx+36, sy, 38, {a:maxA, color:P.bg});
  ink(g, 'Pure GEMM + Max', sx+36, sy+68, 22, on(b, 'matrix', 30)*leftDim, P.green);

  // TopK Block Selection Strip with Pinned Sink (block 0) + Pinned Local (last 2 blocks) + TopK winners!
  const TX = 136, TY = 588, TW = 840, TH = 48;
  const tkA = on(b, 'topk', 30)*leftDim;
  const pinA = on(b, 'sink', 30)*leftDim;
  const WINNERS = [4, 9, 13];
  intervals(g, [TX, TY, TW, TH], 20, Math.max(base*.3, tkA), {
    c1:P.blue, c2:P.purple, hi1:P.green, hi2:P.cyan, base:.25,
    lit:i => WINNERS.includes(i) ? tkA : 0, glow:10,
  });
  // Pinned Sink (block 0, gold) and Pinned Local (blocks 18, 19, cyan).
  if (pinA > 0) {
    g.gradRect([TX, TY, TW/20, TH], P.gold, P.orange, {a:pinA, line:P.white, st:1.5, glow:12});
    g.gradRect([TX+18*TW/20, TY, 2*TW/20, TH], P.cyan, P.green, {a:pinA, line:P.white, st:1.5, glow:12});
  }
  ink(g, 'Sink · 首块', TX+22, TY+TH+28, 20, pinA, P.gold, 'left');
  ink(g, 'TopK Selected · 最高分块', TX+TW*.46, TY+TH+28, 22, tkA, P.green);
  ink(g, 'Local · 局部块', TX+TW, TY+TH+28, 20, on(b, 'local', 30)*leftDim, P.cyan, 'right');

  // Zero Exponentials badge (crossed-out exp).
  const zA = on(b, 'zero', 24)*leftDim;
  const expW = texW('\\exp(\\cdot)', 42);
  tex(g, '\\exp(\\cdot)', 240, 774, 42, {a:zA, color:P.coral});
  if (zA > 0) {
    g.line([240-expW/2-8, 790, 240+expW/2+8, 758], P.coral, 3.5, zA, false, false, false, 8);
  }
  ink(g, 'Zero Exponentials · 推理零指数运算', 350, 774, 26, on(b, 'exps', 24)*leftDim, P.green, 'left');

  // Vertical Stop-Grad Shear Wall between Inference (left) and Training KL Alignment (right).
  const detA = on(b, 'detach', 36);
  g.line([1044, 150, 1044, 830], P.coral, 2.5, Math.max(base*.18, detA), false, true, true, 10*detA);
  ink(g, 'Stop-Grad · Detached', 1044, 122, 22, detA, P.coral);

  // Right half (x = 1100..1810): Training Detached 8:1 KL Alignment.
  const RX = 1120, RW = 660;
  ink(g, 'Training · Detached KL Alignment', RX+RW/2, 76, 28, Math.max(base*.25, trA), P.purple);

  // Top: 8 Main Branch Query Heads averaging their exact attention distribution.
  const klA = on(b, 'kl', 36);
  const alA = on(b, 'aligning', 36);
  ink(g, '8 Main Branch Query Heads · 主干 8 头平均分布', RX+RW/2, 224, 22, trA, P.cyan);
  intervals(g, [RX, 254, RW, 52], 8, Math.max(base*.2, trA), {
    c1:P.cyan, c2:P.green, hi1:P.cyan, hi2:P.green, base:.85, glow:10*alA,
  });
  // Average distribution curve below the 8 heads.
  const avgP:XY[] = Array.from({length:28}, (_, i) => {
    const u = i/27;
    const peak = Math.exp(-((u-.28)**2)/.012)+.75*Math.exp(-((u-.72)**2)/.018);
    return [RX+u*RW, 398-64*peak];
  });
  g.path(avgP, P.cyan, 3, trA, true, false, 8);

  // Glowing KL Alignment S-ribbon pushing the 1 Index Head distribution to match the 8-head average!
  g.zoomRibbon([RX+110, RX+RW-110, 412], [RX+170, RX+RW-170, 560], P.purple, {
    fill2:P.cyan, line:P.gold, st:1.8, a:.62*klA, fillAlpha:.16, t:ramp(f, at(b, 'kl'), 48), glow:10,
  });
  tex(g, `\\mathcal{L}_{\\text{KL}} = D_{\\text{KL}}\\!\\left(${col(P.cyan, '\\bar{p}_{8}')}\\;\\|\\;${col(P.purple, 'p^{I}_{h}')}\\right)`,
    RX+RW/2, 486, 36, {a:klA, write:on(b, 'kl', 48), glow:10*alA});

  // Bottom: 1 Corresponding Index Head.
  const idxP:XY[] = Array.from({length:28}, (_, i) => {
    const u = i/27;
    const raw = .5*Math.exp(-((u-.45)**2)/.06)+.4*Math.exp(-((u-.82)**2)/.04);
    const target = Math.exp(-((u-.28)**2)/.012)+.75*Math.exp(-((u-.72)**2)/.018);
    return [RX+u*RW, 650-64*mix(raw, target, ramp(f, at(b, 'aligning'), 90))];
  });
  g.path(idxP, P.purple, 3.5, Math.max(base*.2, klA), true, false, 10);
  g.gradRect([RX+170, 672, RW-340, 52], P.purple, P.magenta, {a:Math.max(base*.2, trA)*.92, line:P.white, st:1.6, glow:12*alA});
  ink(g, '1 Index Head · 1 个索引头', RX+RW/2, 698, 24, trA, P.white, 'center', 'anchor', 700);
  ink(g, 'Detached Backbone · 主干梯度完全解耦', RX+RW/2, 776, 24, on(b, 'eight', 30), P.gold);
}
