// Act 2.8–2.10: Eq 3 128→16→1 multi-head indexer, Eq 4 4× key pooling, Eq 5 exp-free scoring & detached KL alignment.
import {
  Clock, Stage, P, at, braceH, braceV, check, clamp, col, crossGradBox, dimTo, glideRect, gradBox,
  gradStrip, hPath, hRibbon, hash, ink, mix, on, ramp, stream, surroundingRect, tex, texW,
  vAi, vDI, vHI, vHq, vKI, vKbar, vQhat, type Bounds, type XY,
} from './kit';

// ── 2.8 · Eq 3: 128 → 16 → 1 Compressed Multi-Head Indexer ──────────────────
export function indexHeads(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  g.camera(mix(1, 1.02, ramp(f, at(b, 'eq3'), 950)), 0, 0, [960, 500]);

  // Top centered floating Eq 3 directly on pure black (ZERO slide header, ZERO accent bar!).
  const eqA = Math.max(base*.8, on(b, 'eq3', 20));
  const qRaw = `[\\,q^{I}_{(1,i)};\\,\\dots;\\,q^{I}_{(16,i)}\\,] = \\operatorname{RoPE}(\\operatorname{Norm}(W^{IQ} x^{I}_{i}))`;
  const kRaw = `k^{I}_{j} = \\operatorname{RoPE}(\\operatorname{Norm}(W^{IK} x^{I}_{j}))`;
  const qEq = `[\\,${col(P.purple, 'q^{I}_{(1,i)}')};\\,\\dots;\\,${col(P.purple, 'q^{I}_{(16,i)}')}\\,] = ${col(P.orange, '\\operatorname{RoPE}')}(\\operatorname{Norm}(W^{IQ} x^{I}_{i}))`;
  const kEq = `${col(P.lightCyan, 'k^{I}_{j}')} = ${col(P.orange, '\\operatorname{RoPE}')}(\\operatorname{Norm}(W^{IK} x^{I}_{j}))`;
  tex(g, qEq, 960, 78, 34, {a:eqA, write:Math.max(clamp(f/45), on(b, 'eq3', 50))});
  tex(g, kEq, 960, 146, 34, {a:on(b, 'single', 18), write:on(b, 'single', 46)});
  ink(g, 'Eq 3', 1760, 78, 18, .40*eqA, P.gloss, 'right', 'source');
  // Smooth gliding 1.5px Manim frame tracking Eq 3 query → key projection!
  const qW3 = texW(qRaw, 34), kW3 = texW(kRaw, 34);
  const fH16 = on(b, 'h16', 36), fSgl = on(b, 'single', 36), fMapOut = 1-on(b, 'map', 36);
  if (fH16 > .005 && fMapOut > .005) {
    glideRect(g, [960-qW3/2-14, 52, qW3+28, 52], [960-kW3/2-14, 120, kW3+28, 52], fSgl, P.gold, fH16*fMapOut*.75, 1.5);
  }

  // Quiet shared block set badge floating cleanly on left margin.
  const setA = on(b, 'set', 24);
  tex(g, `${vAi}`, 236, 146, 30, {a:setA, write:on(b, 'set', 36)});
  ink(g, '共享选块', 236, 186, 20, setA, P.gloss);

  // Main architectural diagram: 128 Main Query Heads → 16 Index Query Heads (8:1) → 1 Index Key Head.
  const Y0 = 278, Y1 = 744, H = Y1-Y0;
  const MX = 156, MW = 164;
  const IX = 860, IW = 164;
  const KX = 1466, KW = 294, KY = 434, KH = 154;

  const q128A = Math.max(base*.55, on(b, 'q128', 36));
  const h16A = Math.max(base*.30, on(b, 'h16', 36));
  const k1A = Math.max(base*.25, on(b, 'single', 36));
  const mapA = on(b, 'map', 42);
  const FOCUS = 5;

  // Column 1: 128 Main Branch Query Heads in 16 luminous stacked groups of 8.
  ink(g, 'Main Query Heads', MX+MW/2, Y0-28, 22, q128A, P.cyan);
  tex(g, `${vHq} = 128`, MX+MW/2, Y1+34, 28, {a:q128A});
  for (let i = 0; i < 16; i++) {
    const gy = Y0+i*(H/16), gh = H/16-4;
    const isFocus = i === FOCUS;
    const spot = isFocus ? 1 : mix(1, .24, mapA);
    const pair:[string, string] = i%2 === 0 ? [P.cyan, P.green] : [P.blue, P.lightCyan];
    crossGradBox(g, [MX, gy, MW, gh], pair, [P.gold, P.orange], isFocus ? mapA : 0, q128A*spot, {
      dir:'x', fillAlpha:.88, edge:P.white, st:1.0, main:true,
    });
    if (isFocus && mapA > .02) {
      for (let t = 1; t < 8; t++) g.line([MX+t*(MW/8), gy, MX+t*(MW/8), gy+gh], P.bg, 1, .65*mapA);
      surroundingRect(g, [MX-6, gy-4, MW+12, gh+8], P.gold, mapA*.9, 1.5);
    }
  }

  // Smooth dual-layer horizontal S-ribbons: 128 (16×8) → 16 Index Heads!
  for (let i = 0; i < 16; i++) {
    const y0a = Y0+i*(H/16)+2, y0b = y0a+H/16-6;
    const iy = Y0+(i+.5)*(H/16);
    const isFocus = i === FOCUS;
    const spot = isFocus ? 1 : mix(.75, .18, mapA);
    const t = ramp(f, at(b, 'share')+i*5, 42);
    const baseRibA = Math.max(base*.22, h16A)*spot;
    if (isFocus) {
      hRibbon(g, MX+MW, [y0a, y0b], IX, [iy-8, iy+8], P.purple, {
        fill2:P.cyan, a:baseRibA*(1-mapA), fillAlpha:.18, line:P.lightCyan, st:.95, t:Math.max(base*.35, t),
      });
      hRibbon(g, MX+MW, [y0a, y0b], IX, [iy-8, iy+8], P.gold, {
        fill2:P.orange, a:baseRibA*mapA, fillAlpha:.30, line:P.gold, st:1.8, t:Math.max(base*.35, t),
      });
    } else {
      hRibbon(g, MX+MW, [y0a, y0b], IX, [iy-8, iy+8], P.purple, {
        fill2:P.cyan, a:baseRibA, fillAlpha:.15, line:P.lightCyan, st:.85, t:Math.max(base*.35, t),
      });
    }
    if (isFocus || i%4 === 0) {
      const p = hPath([MX+MW, (y0a+y0b)/2], [IX, iy], 24);
      if (isFocus) {
        stream(g, f, at(b, 'h16')+i*7, p, 88, 1, P.cyan, h16A*spot*(1-mapA), 4.5);
        stream(g, f, at(b, 'h16')+i*7, p, 88, 1, P.gold, h16A*spot*mapA, 5.5);
      } else {
        stream(g, f, at(b, 'h16')+i*7, p, 88, 1, P.cyan, h16A*spot, 4);
      }
    }
  }
  const eightA = on(b, 'eight', 30);
  if (eightA > .005) {
    const fy = Y0+(FOCUS+.5)*(H/16);
    ink(g, '每 8 头一组 (8 : 1)', (MX+MW+IX)/2, fy-28, 22, eightA, P.gold);
  }

  // Column 2: 16 Index Query Heads (H_I = 16).
  ink(g, 'Index Query Heads', IX+IW/2, Y0-28, 22, h16A, P.purple);
  tex(g, `${vHI} = 16`, IX+IW/2, Y1+34, 28, {a:h16A});
  for (let i = 0; i < 16; i++) {
    const gy = Y0+i*(H/16)+2, gh = H/16-6;
    const isFocus = i === FOCUS;
    const spot = isFocus ? 1 : mix(1, .24, mapA);
    crossGradBox(g, [IX, gy, IW, gh], [P.purple, P.magenta], [P.gold, P.orange], isFocus ? mapA : 0, h16A*spot, {
      dir:'x', fillAlpha:.88, edge:P.white, st:1.0, main:true,
    });
    if (isFocus && mapA > .02) surroundingRect(g, [IX-6, gy-4, IW+12, gh+8], P.gold, mapA*.9, 1.5);
  }

  // 16 → 1 crisp matte S-curves sweeping into the Single Index Key Head!
  for (let i = 0; i < 16; i++) {
    const iy = Y0+(i+.5)*(H/16);
    const ky = mix(KY+10, KY+KH-10, i/15);
    const isFocus = i === FOCUS;
    const t = ramp(f, at(b, 'single')+i*4, 42);
    const spot = isFocus ? 1 : mix(.55, .20, mapA);
    if (isFocus) {
      g.bezier([IX+IW, iy], [1220, iy], [1300, ky], [KX-6, ky], P.lightCyan, {
        st:1.4, a:k1A*spot*(1-mapA), t:Math.max(base*.25, t),
      });
      g.bezier([IX+IW, iy], [1220, iy], [1300, ky], [KX-6, ky], P.gold, {
        st:2.4, a:k1A*spot*mapA, t:Math.max(base*.25, t),
      });
    } else {
      g.bezier([IX+IW, iy], [1220, iy], [1300, ky], [KX-6, ky], P.lightCyan, {
        st:1.2, a:k1A*spot, t:Math.max(base*.25, t),
      });
    }
    if (isFocus || i%4 === 0) {
      const p = hPath([IX+IW, iy], [KX-6, ky], 24);
      stream(g, f, at(b, 'single')+i*9, p, 94, 1, isFocus ? P.gold : P.lightCyan, k1A*spot, isFocus ? 5 : 4);
    }
  }

  // Column 3: Single Index Key Head (d_I = 128, luminous gradient split: 64 RoPE + 64 Non-RoPE).
  const ropeA = on(b, 'rope', 30);
  ink(g, '唯一索引键头', KX+KW/2, KY-44, 22, k1A, P.lightCyan);
  braceH(g, KX, KX+KW/2-3, KY-6, -1, P.orange, ropeA*.9, 12);
  braceH(g, KX+KW/2+3, KX+KW, KY-6, -1, P.lightCyan, ropeA*.9, 12);
  gradBox(g, [KX, KY, KW/2, KH], P.orange, P.gold, k1A*mix(.44, 1, ropeA), {dir:'y', fillAlpha:.90, edge:P.white, st:1.35, main:true});
  gradBox(g, [KX+KW/2, KY, KW/2, KH], P.blue, P.lightCyan, k1A, {dir:'y', fillAlpha:.88, edge:P.white, st:1.35, main:true});
  tex(g, 'd_{R}=64', KX+KW*.25, KY+KH/2, 24, {a:k1A*mix(.55, 1, ropeA), color:P.bg});
  tex(g, '64\\;\\text{No-RoPE}', KX+KW*.75, KY+KH/2, 20, {a:k1A, color:P.bg});
  ink(g, 'Per-Head Norm + RoPE', KX+KW/2, KY+KH+28, 20, on(b, 'norm', 30), P.gloss);
  tex(g, `${vDI} = 128`, KX+KW/2, KY+KH+66, 28, {a:on(b, 'd128', 24)});

  // Concise bottom synthesis directly on pure black.
  ink(g, '轻量高效与多元检索', 960, 846, 24, on(b, 'balancing', 30), P.green);
}

// ── 2.9 · Eq 4: 4× Key-Sequence Compression Pooling ─────────────────────────
const POOL_W = [
  [.15, .52, .23, .10],
  [.08, .18, .61, .13],
  [.44, .31, .14, .11],
  [.12, .22, .19, .47],
];

export function poolKeys(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  const X0 = 160, W = 1600, CW = W/16;

  // Top centered floating Eq 4 directly on pure black (NO slide header!).
  const eq4A = Math.max(base*.85, on(b, 'eq4', 20));
  const wRaw = `w_{j} = \\operatorname{softmax}_{j\\in W}\\!\\left(\\hat{q}^{\\top} k^{I}_{j}\\right)`;
  const kRaw = `\\bar{k}^{I}_{W} = \\sum_{j\\in W} w_{j}\\,k^{I}_{j}`;
  const wEq = `w_{j} = \\operatorname{softmax}_{j\\in W}\\!\\left(${vQhat}^{\\top} ${vKI}\\right)`;
  const kEq = `${vKbar} = \\sum_{j\\in W} w_{j}\\,${vKI}`;
  const fullEq4 = `${wEq}, \\qquad ${kEq}`;
  tex(g, fullEq4, 960, 84, 34, {a:eq4A, write:Math.max(clamp(f/45), on(b, 'eq4', 52))});
  ink(g, 'Eq 4', 1760, 84, 18, .40*eq4A, P.gloss, 'right', 'source');
  // Smooth gliding Manim SurroundingRectangle: softmax weights w_j → pooled key \bar{k}^I_W!
  const fullW4 = texW(`${wRaw}, \\qquad ${kRaw}`, 34);
  const wW4 = texW(wRaw, 34), kW4 = texW(kRaw, 34);
  const eq4L = 960-fullW4/2, eq4R = 960+fullW4/2;
  const fSoft = on(b, 'softmax', 36), fRep = on(b, 'rep', 36);
  if (fSoft > .005) {
    const bW:Bounds = [eq4L-12, 54, wW4+24, 60];
    const bK:Bounds = [eq4R-kW4-12, 54, kW4+24, 60];
    glideRect(g, bW, bK, fRep, P.gold, fSoft*(1-on(b, 'cuts', 40)*.4)*.82, 1.5);
  }

  // Quiet quadratic note before `cuts`, fading softly once 4× compression takes over.
  ink(g, '1M Raw Keys (Quadratic Scan)', 160, 146, 20, on(b, 'million', 30)*dimTo(1-on(b, 'cuts', 40), .24), P.coral, 'left');

  // Row 1: 16 raw matte index keys grouped into 4 document-aligned windows W_1..W_4.
  const Y0 = 212, H0 = 64;
  const winA = on(b, 'window', 36);
  const softA = on(b, 'softmax', 36);
  const sweep = ramp(f, at(b, 'learned'), 115);

  gradStrip(g, [X0, Y0, W, H0], 16, Math.max(base*.55, on(b, 'keyseq', 30)), {
    c1:P.blue, c2:P.lightCyan, hi1:P.blue, hi2:P.lightCyan, baseAlpha:.30, edge:P.white, main:true,
  });
  // Inside each cell, luminous gold→orange softmax weight bar rises smoothly proportional to w_j!
  if (softA > .005) {
    for (let wi = 0; wi < 4; wi++) {
      for (let j = 0; j < 4; j++) {
        const idx = wi*4+j, wv = POOL_W[wi][j];
        const bh = Math.max(3, (H0-8)*wv*softA);
        gradBox(g, [X0+idx*CW+5, Y0+H0-4-bh, CW-10, bh], P.gold, P.orange, softA, {
          dir:'y', fillAlpha:.90, edge:P.white, st:.9, main:false,
        });
      }
    }
  }
  // 4 clean Manim top curly braces marking W_1..W_4.
  for (let wi = 0; wi < 4; wi++) {
    const wx0 = X0+wi*4*CW+4, wx1 = X0+(wi+1)*4*CW-4;
    braceH(g, wx0, wx1, Y0-8, -1, P.gold, winA, 14);
    tex(g, `W_{${wi+1}}`, (wx0+wx1)/2, Y0-38, 24, {a:winA, color:P.gold});
  }
  // Crisp matte learned query beam q_hat sweeping across the 4 windows.
  if (sweep > 0 && sweep < 1) {
    const qx = X0+W*sweep;
    const env = clamp(6*sweep)*clamp(6*(1-sweep));
    g.line([qx, Y0-12, qx, Y0+H0+16], P.gold, 2.8, env);
    g.dot(qx, Y0+H0+18, 4.5, P.gold, env);
  }
  tex(g, `${vQhat} \\in \\mathbb{R}^{128}`, 1760, 146, 26, {
    align:'right', a:on(b, 'qhat', 18), write:on(b, 'qhat', 36),
  });

  // 4 luminous funnels compressing 4 raw keys → 1 cyan→emerald representative key!
  const Y1 = 410, H1 = 56, RW = 224;
  const poolA = on(b, 'pooled', 40);
  const repA = on(b, 'rep', 36);
  for (let wi = 0; wi < 4; wi++) {
    const wx0 = X0+wi*4*CW+6, wx1 = X0+(wi+1)*4*CW-6;
    const cx = (wx0+wx1)/2;
    const t = ramp(f, at(b, 'pooled')+14*wi, 46);
    g.zoomRibbon([wx0, wx1, Y0+H0+2], [cx-RW/2, cx+RW/2, Y1-2], P.green, {
      fill2:P.lightCyan, line:P.green, st:1.35, a:.66*poolA, fillAlpha:.18, t, main:false,
    });
    gradBox(g, [cx-RW/2, Y1, RW, H1], P.cyan, P.green, Math.max(base*.25, repA)*t, {
      dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true,
    });
    tex(g, `\\bar{k}^{I}_{W_{${wi+1}}}`, cx, Y1+H1/2, 26, {a:repA*t, color:P.bg});
  }
  ink(g, '每 16 词元块仅留 4 压缩键', 960, Y1+H1+32, 22,
    on(b, 'leaving', 30), P.green);

  // Lower-Left: Twin 4× Compression Bars (Indexer Compute ÷ 4 & Index Cache ÷ 4) on hairline tracks!
  const LX = 180, BW = 640;
  const cutA = on(b, 'cuts', 30), cT = ramp(f, at(b, 'compute'), 78), sT = ramp(f, at(b, 'storage'), 78);
  const x4A = on(b, 'x4', 24);
  const drawCutBar = (y:number, label:string, t:number, c1:string, c2:string) => {
    const wNow = mix(BW, BW/4, t);
    ink(g, label, LX, y-22, 22, cutA, P.white, 'left');
    g.line([LX, y+34, LX+BW, y+34], P.axis, 1.2, cutA, false, true);
    g.rect([LX, y, BW, 34], P.axis, 1, cutA*.45, false, true);
    gradBox(g, [LX, y, wNow, 34], c1, c2, cutA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.3, main:true});
    tex(g, `4\\times\\;\\text{Cut}`, LX+BW/4+28, y+17, 28, {align:'left', a:x4A*t, color:P.gold});
  };
  drawCutBar(604, '索引器算力 (Indexer Compute)', cT, P.blue, P.lightCyan);
  drawCutBar(710, '索引键缓存 (Index Cache)', sT, P.purple, P.magenta);

  // Lower-Right: Main Branch KV remains 100% uncompressed!
  const RX = 1080, RBW = 660;
  const mainA = on(b, 'main', 32);
  if (mainA > .005) {
    ink(g, '主干原始键值 (Main Branch KV)', RX, 626, 22, mainA, P.cyan, 'left');
    gradBox(g, [RX, 650, RBW, 44], P.blue, P.lightCyan, mainA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    ink(g, '100% Uncompressed', RX+RBW/2, 672, 22, mainA, P.bg, 'center', 'anchor', 700);
    check(g, RX+12, 738, 20, P.green, on(b, 'uncompressed', 30));
    ink(g, '主干读取无损键值', RX+42, 738, 22,
      on(b, 'uncompressed', 30), P.green, 'left');
  }
}

// ── 2.10 · Eq 5: Exp-Free Inference Scoring + Detached 8:1 KL Alignment ─────
export function scoreBlocks(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  const trA = on(b, 'training', 40);
  const leftDim = dimTo(1-trA*.72, .24);

  // Top centered floating Eq 5 directly on pure black (NO slide header!).
  const eqA = Math.max(base*.85, on(b, 'eq5', 20));
  const eq5 = `S_{i,b} = \\max_{h\\in[1,${vHI}]}\\; \\max_{W\\in\\mathcal{B}_{b}} \\frac{${col(P.purple, 'q^{I}_{(h,i)}')}^{\\top} ${vKbar}}{\\sqrt{${vDI}}}`;
  tex(g, eq5, 960, 88, 34, {a:eqA*dimTo(1-trA*.45, .48), write:Math.max(clamp(f/45), on(b, 'eq5', 52))});
  ink(g, 'Eq 5', 1760, 88, 18, .40*eqA, P.gloss, 'right', 'source');

  // ── LEFT ZONE (x = 136..950): Inference — Pure GEMM + Max, Zero exp() ──
  const GX = 148, GY = 246, GW = 400, GH = 240;
  const cols = 4, rows = 8;
  const cw = GW/cols, rh = GH/rows;
  const gridA = Math.max(base*.55, on(b, 'scores', 30))*leftDim;
  const maxA = on(b, 'max', 38);
  const PEAK_R = 2, PEAK_C = 2;

  ink(g, '4 压缩窗', GX+GW/2, GY-24, 20, on(b, 'four', 30)*leftDim, P.lightCyan);
  braceV(g, GY, GY+GH, GX-12, -1, P.purple, on(b, 'h16', 30)*leftDim*.85, 14);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const peak = r === PEAK_R && c === PEAK_C;
      const v = .22+.48*hash(r*11+c*7, 3);
      const cellA = gridA*(peak ? 1 : v*mix(1, .28, maxA));
      crossGradBox(g, [GX+c*cw+2, GY+r*rh+2, cw-4, rh-4], [P.purple, P.magenta], [P.gold, P.orange], peak ? maxA : 0, cellA, {
        dir:'x', fillAlpha:.88, edge:P.white, st:1.0, main:true,
      });
    }
  }
  if (maxA > .02) {
    surroundingRect(g, [GX+PEAK_C*cw-2, GY+PEAK_R*rh-2, cw+4, rh+4], P.gold, maxA*leftDim, 1.8);
  }
  ink(g, '16 索引头', GX+GW/2, GY+GH+28, 20, on(b, 'h16', 30)*leftDim, P.purple);

  // Max reduction arrow from peak cell → luminous gold→orange S_{i,b} block!
  const px = GX+(PEAK_C+.5)*cw, py = GY+(PEAK_R+.5)*rh;
  const sx = 768, sy = 366;
  const maxVis = maxA*leftDim;
  if (maxVis > .005) {
    g.bezier([px+cw/2+4, py], [626, py], [642, sy], [sx-68, sy], P.gold, {
      st:2.4, a:maxVis, t:ramp(f, at(b, 'max'), 44), arrow:true, main:true,
    });
    ink(g, 'max', 636, py-22, 22, maxVis, P.gold);
    gradBox(g, [sx-62, sy-42, 168, 84], P.gold, P.orange, maxVis, {dir:'x', fillAlpha:.92, edge:P.white, st:1.4, main:true});
    tex(g, 'S_{i,b}', sx+22, sy, 36, {a:maxVis, color:P.bg});
    ink(g, 'Pure GEMM + Max', sx+22, sy+66, 20, on(b, 'matrix', 30)*leftDim, P.green);
  }

  // TopK Block Selection Strip with Pinned Sink (block 0) + Pinned Local (blocks 18..19) + TopK winners!
  const TX = 148, TY = 576, TW = 796, TH = 46;
  const tkA = on(b, 'topk', 32)*leftDim;
  const pinA = on(b, 'sink', 32)*leftDim;
  const WINNERS = [4, 9, 13];
  gradStrip(g, [TX, TY, TW, TH], 20, Math.max(base*.30, tkA), {
    c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.green, baseAlpha:.24, hiAlpha:.90,
    lit:i => WINNERS.includes(i) ? tkA : 0, edge:P.white, main:true,
  });
  if (pinA > .005) {
    gradBox(g, [TX, TY, TW/20, TH], P.gold, P.orange, pinA, {dir:'y', fillAlpha:.92, edge:P.white, st:1.4, main:true});
    gradBox(g, [TX+18*TW/20, TY, 2*TW/20, TH], P.blue, P.lightCyan, pinA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
  }
  ink(g, 'Sink 首块', TX+12, TY+TH+26, 20, pinA, P.gold, 'left');
  ink(g, 'TopK 最高分块', TX+TW*.46, TY+TH+26, 20, tkA, P.green);
  ink(g, 'Local 局部块', TX+TW, TY+TH+26, 20, on(b, 'local', 30)*leftDim, P.cyan, 'right');

  // Crossed-out exp(·) floating cleanly on pure black.
  const zA = on(b, 'zero', 24)*leftDim;
  if (zA > .005) {
    const expW = texW('\\exp(\\cdot)', 38);
    tex(g, '\\exp(\\cdot)', 250, 766, 38, {a:zA, color:P.coral});
    g.line([250-expW/2-8, 780, 250+expW/2+8, 752], P.coral, 3, zA);
    ink(g, '推理零指数运算', 348, 766, 24, on(b, 'exps', 24)*leftDim, P.green, 'left');
  }

  // ── CENTER DIVIDER: Crisp Dashed Stop-Grad Boundary ──
  const detA = on(b, 'detach', 36);
  g.line([1018, 198, 1018, 804], P.coral, 2, Math.max(base*.20, detA), false, true, true);
  ink(g, '断开梯度 (Stop-Grad)', 1018, 174, 20, detA, P.coral);

  // ── RIGHT ZONE (x = 1094..1760): Training — Detached 8:1 KL Alignment ──
  const RX = 1096, RW = 656;
  const klA = on(b, 'kl', 36);
  const alT = ramp(f, at(b, 'aligning'), 96);

  if (Math.max(base*.20, trA) > .005) {
    ink(g, '主干 8 查询头', RX+RW/2, 218, 22, trA, P.cyan);
    gradStrip(g, [RX, 246, RW, 48], 8, Math.max(base*.20, trA), {
      c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.lightCyan, baseAlpha:.88, edge:P.white, main:true,
    });
    // Smooth averaged attention distribution curve \bar{p}_8 on quiet baseline.
    g.line([RX, 392, RX+RW, 392], P.axis, 1.2, trA, false, true);
    const avgP:XY[] = Array.from({length:36}, (_, i) => {
      const u = i/35;
      const pk = Math.exp(-((u-.28)**2)/.012)+.75*Math.exp(-((u-.72)**2)/.018);
      return [RX+u*RW, 392-68*pk];
    });
    g.poly([...avgP, [RX+RW, 392], [RX, 392]], {fill:P.cyan, fill2:P.blue, a:trA, fillAlpha:.22, main:false});
    g.path(avgP, P.cyan, 2.8, trA, true);

    // Clean KL formula & vertical alignment arrow with Manim SurroundingRectangle!
    if (klA > .005) {
      g.line([RX+RW/2, 412, RX+RW/2, 444], P.purple, 2, klA, true);
      const klRaw = `\\mathcal{L}_{\\text{KL}} = D_{\\text{KL}}\\!\\left(\\bar{p}_{8}\\;\\|\\;p^{I}_{h}\\right)`;
      const klW = texW(klRaw, 34);
      tex(g, `\\mathcal{L}_{\\text{KL}} = D_{\\text{KL}}\\!\\left(${col(P.cyan, '\\bar{p}_{8}')}\\;\\|\\;${col(P.purple, 'p^{I}_{h}')}\\right)`,
        RX+RW/2, 482, 34, {a:klA, write:on(b, 'kl', 48)});
      surroundingRect(g, [RX+RW/2-klW/2-14, 454, klW+28, 56], P.gold, on(b, 'aligning', 30)*.82, 1.5);
      g.line([RX+RW/2, 518, RX+RW/2, 550], P.purple, 2, klA, true);
    }

    // Bottom: 1 Index Head whose distribution curve p^I_h physically morphs to match \bar{p}_8!
    g.line([RX, 650, RX+RW, 650], P.axis, 1.2, Math.max(base*.20, klA), false, true);
    const idxP:XY[] = Array.from({length:36}, (_, i) => {
      const u = i/35;
      const raw = .50*Math.exp(-((u-.45)**2)/.06)+.40*Math.exp(-((u-.82)**2)/.04);
      const tgt = Math.exp(-((u-.28)**2)/.012)+.75*Math.exp(-((u-.72)**2)/.018);
      return [RX+u*RW, 650-68*mix(raw, tgt, alT)];
    });
    g.poly([...idxP, [RX+RW, 650], [RX, 650]], {fill:P.purple, fill2:P.magenta, a:Math.max(base*.18, klA), fillAlpha:.22, main:false});
    g.path(idxP, P.purple, 3, Math.max(base*.20, klA), true);

    gradBox(g, [RX+176, 676, RW-352, 48], P.purple, P.magenta, Math.max(base*.20, trA), {
      dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true,
    });
    ink(g, '1 索引头', RX+RW/2, 700, 22, trA, P.white, 'center', 'anchor', 700);
    ink(g, '主干梯度解耦', RX+RW/2, 766, 22, on(b, 'eight', 30), P.gold);
  }
}
