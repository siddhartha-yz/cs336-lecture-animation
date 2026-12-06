// Act 6.1–6.3: Domestic supernode landscape, speculative online Softmax (~10%), standalone indexer & fused TP GEMMs.
import {
  P, at, bez, cell, check, clamp, cross, dial, dimTo, hCtl, hPath, heading, ink, intervals, mix, mono,
  off, on, packet, ramp, sCtl, stream, tex, texW, trace, vM, vP, vS, vSj, type Draw, type XY,
} from './kit';

// ── 6.1 ─────────────────────────────────────────────────────────────────────
export const fabric:Draw = (g, b) => {
  const f = b.frame;
  g.camera(mix(1, 1.022, ramp(f, at(b, 'link'), 1200)), 0, 0, [960, 480]);

  // A · Chapter card (matches Act 4 chapter rhythm).
  const card = clamp(f/16)*off(b, 'section', 38);
  if (card > 0) {
    const L = 440*ramp(f, 0, 52);
    g.line([960-L, 470, 960+L, 470], P.gold, 2.5, card, false, false, false, 10);
    ink(g, 'ACT 6', 960, 326, 104, card*ramp(f, 4, 28), P.white);
    ink(g, '§3.3.1–§3.3.3 · pp. 20–24', 960, 408, 30, card*on(b, 'opening', 32), P.gold, 'center', 'source');
    ink(g, '极限推理底座（上）：国产超节点、MFlashKV 与 AFD', 960, 534, 42, card*ramp(f, 18, 36), P.white);
    ink(g, 'Domestic Supernodes, MFlashKV & Attention–FFN Disaggregation', 960, 602, 28, card*ramp(f, 28, 38), P.gloss);
  }

  // B · Supernode fabric arena.
  const stage = on(b, 'section', 44);
  if (stage <= 0) return;
  heading(g, 'Domestic Supernode Arena · §3.3.1', '国产超节点关键路径与三大算子优化', stage);

  const zA = on(b, 'zhenwu', 36), aA = on(b, 'ascend', 36);
  const lnk = on(b, 'link', 72);
  const focusTop = dimTo(1-on(b, 'three', 40)*.35, .55);

  // Two supernode die fabrics (left: Zhenwu M890, right: Ascend 950DT).
  const dies = [
    {x:140, name:'Zhenwu M890', zh:'真武 M890', a:zA, c1:P.blue, c2:P.cyan},
    {x:1340, name:'Ascend 950DT', zh:'昇腾 950DT', a:aA, c1:P.blue, c2:P.green},
  ] as const;

  dies.forEach(({x, name, zh, a, c1, c2}, di) => {
    const y = 266, w = 440, h = 236;
    const ghost = stage*(1-a)*.45;
    if (ghost > 0) g.rect([x, y, w, h], P.axis, 1.5, ghost, true, true);
    if (a <= 0) return;
    const vis = a*focusTop;
    g.rect([x, y, w, h], c2, 2, vis, true, false, 10*vis);
    ink(g, `${name} · ${zh}`, x+w/2, y-32, 26, vis, P.white);
    // Internal compute & HBM tile strips (Part-3 interval bars, no flat glass box).
    for (let r = 0; r < 3; r++) {
      const py = y+28+r*64;
      intervals(g, [x+28, py, w-56, 42], 8, vis, {
        c1, c2, hi1:P.cyan, hi2:c2, base:.32,
        lit:i => .25+.55*clamp(Math.sin((f*.035)+i*.7+r*1.3+di)*.5+.5), glow:6,
      });
    }
    // Edge optical ports facing the center interconnect.
    const px = di === 0 ? x+w : x;
    for (let p = 0; p < 5; p++) {
      const py = y+44+p*37;
      g.dot(px, py, 5, P.lightCyan, vis, false, 6*vis);
    }
  });

  // High-speed inter-device fabric lanes with bidirectional glowing packets.
  if (lnk > 0) {
    const vis = lnk*focusTop;
    // Soft translucent ribbon behind lanes.
    g.poly([[580, 304], [1340, 304], [1340, 464], [580, 464]], {fill:P.blue, fill2:P.cyan, a:.14*vis, line:P.cyan, st:0});
    ink(g, 'Ultra-Fast Interconnect · 极速卡间互连', 960, 274, 24, vis, P.lightCyan);
    for (let i = 0; i < 5; i++) {
      const y0 = 310+i*37;
      const arch = (i-2)*12;
      const p0:XY = [580, y0], p1:XY = [1340, y0];
      const c1:XY = [820, y0+arch], c2:XY = [1100, y0-arch];
      g.bezier(p0, c1, c2, p1, i%2 ? P.cyan : P.lightCyan, {st:2.6, a:.72*vis, t:lnk, glow:8*vis, main:i === 2});
      const pts:XY[] = Array.from({length:29}, (_, k) => bez(p0, c1, c2, p1, k/28));
      const rev = i%2 === 1 ? [...pts].reverse() : pts;
      stream(g, f, at(b, 'link')+i*12, rev, 68+i*7, 2, i%2 ? P.gold : P.lightCyan, vis, 5.5);
    }
  }

  // Tightly balanced Compute vs Memory Bandwidth fulcrum.
  const comp = on(b, 'compute', 46), mem = on(b, 'memory', 46), bal = on(b, 'balanced', 36);
  const FY = 584, arm = 500;
  if (comp > 0 || mem > 0) {
    const vis = focusTop;
    g.line([960-arm, FY, 960+arm, FY], P.axis, 1.5, .45*Math.max(comp, mem)*vis);
    if (comp > 0) {
      const w = arm*comp;
      g.gradRect([960-w, FY-14, w, 28], P.blue, P.cyan, {a:.9*comp*vis, line:P.lightCyan, st:1.2, glow:8*comp*vis});
      ink(g, 'Compute · 算力', 960-arm, FY+42, 24, comp*vis, P.cyan, 'left');
    }
    if (mem > 0) {
      const w = arm*mem;
      g.gradRect([960, FY-14, w, 28], P.cyan, P.green, {a:.9*mem*vis, line:P.lightCyan, st:1.2, glow:8*mem*vis});
      ink(g, 'Memory Bandwidth · 显存带宽', 960+arm, FY+42, 24, mem*vis, P.green, 'right');
    }
    if (bal > 0) {
      g.poly([[960, FY-22], [974, FY], [960, FY+22], [946, FY]], {fill:P.gold, line:P.white, st:1.5, a:bal*vis, glow:12*bal});
      ink(g, 'Tightly Balanced · 配比咬合', 960, FY-44, 24, bal*vis, P.gold);
    }
  }

  // Three critical-path surgical optimizations along bottom rail (optical dials + gradient rails).
  const three = on(b, 'three', 34);
  if (three > 0) {
    g.line([140, 676, 1780, 676], P.axis, 1.2, .5*three);
    const items = [
      {cue:'soft', n:'01', color:P.green, c2:P.cyan, en:'Speculative Online Softmax', zh:'投机在线 Softmax · ~10%', x:160},
      {cue:'idx', n:'02', color:P.purple, c2:P.magenta, en:'Standalone 2-Layer Indexer', zh:'独立前瞻索引器 · −10% Lat', x:720},
      {cue:'tp', n:'03', color:P.cyan, c2:P.blue, en:'Fused TP QK / O GEMMs', zh:'融合张量并行核 · −8% Lat', x:1280},
    ] as const;
    items.forEach(({cue, n, color, c2, en, zh, x}) => {
      const a = on(b, cue, 34);
      const t = ramp(f, at(b, cue), 56);
      dial(g, x+36, 760, 26, t, color, three*mix(.25, 1, a), a);
      mono(g, n, x+36, 760, 20, three*mix(.35, 1, a), a > .3 ? P.white : P.gloss);
      g.gradRect([x+82, 714, 396*a, 8], color, c2, {a:a, line:color, st:0, glow:8*a});
      ink(g, en, x+82, 750, 24, a, P.white, 'left');
      ink(g, zh, x+82, 800, 22, a, color, 'left');
    });
  }
};

// ── 6.2 ─────────────────────────────────────────────────────────────────────
const BASE_Y = 540;
const SORTED_H = [258, 212, 174, 144, 118, 92, 74, 58, 42];
const UNSORTED_H = [144, 258, 92, 212, 118, 58, 174, 42, 74];
const BAR_XS = [166, 272, 368, 456, 544, 632, 720, 808, 944];

export const softmax:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'Speculative Online Softmax · MSA2', '降序 TopK 首块含极值 · 参考值不变性投机', intro);

  const scores = on(b, 'scores', 36);
  const sort = on(b, 'sort', 74);
  const first = on(b, 'first', 36);
  const maxOn = on(b, 'max', 38);
  const skip = on(b, 'skip', 64);
  const rescale = on(b, 'rescale', 36);
  const fallback = on(b, 'fallback', 44);
  const exact = on(b, 'exact', 34);

  // Baseline for sparse KV blocks (visible early so stage is never empty).
  g.line([152, BASE_Y, 1044, BASE_Y], P.white, 2, intro, false, true);
  g.line([152, BASE_Y, 152, 230], P.white, 2, intro, false, true);
  ink(g, 'Score · 注意力分数', 152, 206, 22, intro, P.gloss, 'left');

  // Sparse KV blocks morphing smoothly from unsorted into descending TopK order.
  const barA = mix(.32, 1, scores);
  SORTED_H.forEach((hS, i) => {
    const h = mix(UNSORTED_H[i], hS, sort);
    const x = BAR_XS[i], w = 64;
    const isFirst = i === 0;
    const dimRest = isFirst ? 1 : mix(1, .34, skip);
    const c1 = isFirst ? (sort > .4 ? P.orange : P.blue) : P.blue;
    const c2 = isFirst ? (sort > .4 ? P.gold : P.cyan) : P.cyan;
    g.gradRect([x, BASE_Y-h, w, h], c1, c2, {
      dir:'y', a:barA*dimRest, line:isFirst && first > .2 ? P.gold : P.white,
      st:isFirst && first > .2 ? 2 : 1.2, glow:isFirst ? 14*first : 0,
    });
  });
  ink(g, '· · ·', 902, BASE_Y-64, 30, intro*barA, P.gloss);
  ink(g, 'Block 1', BAR_XS[0]+32, BASE_Y+32, 22, first, P.gold);
  ink(g, 'Block 2', BAR_XS[1]+32, BASE_Y+32, 22, on(b, 'top', 30)*mix(1, .5, skip), P.gloss);
  ink(g, 'Block 128', BAR_XS[8]+32, BASE_Y+32, 22, on(b, 'top', 30)*mix(1, .5, skip), P.gloss);
  ink(g, 'TopK Descending · 按索引分数降序', 595, BASE_Y+68, 22, on(b, 'top', 34), P.lightCyan);

  // Running maximum horizon m held by Block 1.
  if (maxOn > 0) {
    const my = BASE_Y-SORTED_H[0];
    g.line([BAR_XS[0]+32, my, mix(BAR_XS[0]+32, 1030, maxOn), my], P.gold, 2.5, maxOn, false, true, true, 10*maxOn);
    g.dot(BAR_XS[0]+32, my, 8, P.gold, maxOn, true, 12*maxOn);
    tex(g, vM, BAR_XS[0]+32, my-32, 36, {a:maxOn, write:on(b, 'max', 32), glow:10*maxOn});
  }

  // Green speculative skip arc vaulting across Blocks 2..128.
  if (skip > 0) {
    const p0:XY = [BAR_XS[0]+64, BASE_Y-SORTED_H[0]+14];
    const p1:XY = [BAR_XS[8]+32, BASE_Y-SORTED_H[8]-18];
    const c1:XY = [BAR_XS[2], 195], c2:XY = [BAR_XS[7], 195];
    g.bezier(p0, c1, c2, p1, P.green, {st:4, a:skip, t:skip, arrow:true, main:true, glow:12*skip});
    const arcPts:XY[] = Array.from({length:33}, (_, k) => bez(p0, c1, c2, p1, k/32));
    stream(g, f, at(b, 'skip')+24, arcPts, 76, 2, P.green, skip, 6);
    ink(g, 'Speculative Accumulate · 跳过 127 块', 645, 196, 24, skip, P.green);

    // Crossed-out skipped ops below Blocks 2..128.
    const sy = 660;
    cross(g, 200, sy, 9, P.coral, skip);
    ink(g, 'Per-Block Max Reduction', 226, sy, 24, skip*.78, P.gloss, 'left');
    g.line([224, sy, 514, sy], P.coral, 2, skip*.85);
    if (rescale > 0) {
      cross(g, 586, sy, 9, P.coral, rescale);
      ink(g, 'Output Rescaling · 输出重缩放', 612, sy, 24, rescale*.78, P.gloss, 'left');
      g.line([610, sy, 944, sy], P.coral, 2, rescale*.85);
    }
  }

  // Right column: colour-linked online Softmax invariance derivation (pure LaTeX Write).
  const RX = 1120;
  const inv = on(b, 'invariant', 28);
  if (inv > 0) {
    g.data([RX-22, 232, 6, 48], P.gold, inv);
    ink(g, 'Reference-m Invariance · 参考值不变性', RX, 244, 26, inv, P.lightCyan, 'left');
    ink(g, 'Numerator & denominator share reference', RX, 284, 22, inv, P.gloss, 'left');
  }
  const den = on(b, 'denom', 18);
  if (den > 0) {
    tex(g, `\\frac{\\sum_{j}\\exp(${vSj}-${vM})\\,V_{j}}{\\sum_{j}\\exp(${vSj}-${vM})}`, RX+320, 376, 40,
      {a:den, write:on(b, 'denom', 48), glow:8*den});
  }
  const expOn = on(b, 'exp', 18);
  if (expOn > 0) {
    tex(g, `${vP} = \\exp(${vS} - ${vM})`, RX+320, 484, 44,
      {a:expOn, write:on(b, 'exp', 48), glow:12*expOn});
  }

  // Violation fallback guard branch (right lower).
  if (fallback > 0) {
    const f0:XY = [RX, 594], f1:XY = [RX+610, 594];
    const fc1:XY = [RX+160, 540], fc2:XY = [RX+450, 540];
    g.bezier(f0, fc1, fc2, f1, P.orange, {st:3, a:fallback, t:fallback, arrow:true, dashed:true, main:true, glow:8*fallback});
    g.dot(f0[0], f0[1], 6, P.orange, fallback, true);
    g.dot(f1[0], f1[1], 6, P.orange, fallback, true);
    ink(g, 'Fallback on Violation · 违例回退完整更新', RX+305, 634, 24, fallback, P.orange);
    if (exact > 0) {
      check(g, RX+190, 684, 22, P.green, exact);
      ink(g, 'Exact Accuracy · 精度无损', RX+218, 684, 26, exact, P.green, 'left');
    }
  }

  // Bottom speedup gauge (Part-3 interval bar).
  const spd = on(b, 'speed', 36), pct = on(b, 'percent', 28);
  const GY = 758;
  g.rect([600, GY, 720, 38], P.axis, 1.2, .35*intro*(1-spd), true, true);
  if (spd > 0) {
    ink(g, 'MSA2 Speedup · 核函数提速', 152, GY+18, 26, spd, P.white, 'left');
    intervals(g, [600, GY, 720, 38], 10, spd, {
      c1:P.blue, c2:P.cyan, hi1:P.gold, hi2:P.green, base:.32,
      lit:i => i === 9 ? pct : 0, glow:12,
    });
    ink(g, '1.0×', 636, GY+19, 20, spd, P.bg);
    ink(g, '~10%', 1390, GY+18, 46, pct, P.gold, 'left', 'number', 700);
    ink(g, 'Faster · 提速', 1538, GY+20, 24, pct, P.green, 'left');
  }
};

// ── 6.3 ─────────────────────────────────────────────────────────────────────
export const gemm:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'Standalone Indexer & Fused TP GEMMs · §3.3.1', '独立前瞻索引器并行前跑与融合小批解码计算', intro);

  // ── Upper Half: 2-Layer Lookahead Indexer Offload ──
  const serial = on(b, 'serial', 32);
  const fast = on(b, 'fast', 32);
  const look = on(b, 'look', 32);
  const split = on(b, 'standalone', 78);
  const lat = on(b, 'lat', 32);
  const cost = on(b, 'cost', 32);
  const upDim = dimTo(1-on(b, 'small', 44)*.38, .55);

  const T0 = 368, T1 = 1320, Y_MAIN = 232, Y_DEV = 342, BH = 46;
  const upA = Math.max(intro*.6, serial)*upDim;

  ink(g, 'Main Model · 主模型', 344, Y_MAIN, 24, upA, P.white, 'right');
  g.line([T0, Y_MAIN, T1, Y_MAIN], P.axis, 1.5, .65*upA, false, true);
  ink(g, 'Standalone · 独立组', 344, Y_DEV, 24, Math.max(intro*.3, look)*upDim, P.purple, 'right');
  g.line([T0, Y_DEV, T1, Y_DEV], P.axis, 1.5, .55*Math.max(intro*.3, look)*upDim);

  // Main block 1.
  cell(g, [T0+16, Y_MAIN-BH/2, 224, BH], P.blue, P.cyan, 'Layer n − 1', upA, {size:21});
  // Tiny fast supernode comm sliver (shows overlapping indexer with comm saves little).
  if (fast > 0) {
    const commA = fast*(1-split)*upDim;
    cell(g, [T0+248, Y_MAIN-BH/2, 42, BH], P.cyan, P.lightCyan, '', commA);
    ink(g, 'Fast Comm · 极速通信', T0+269, Y_MAIN-44, 20, commA, P.lightCyan);
  }
  // 2-Layer Lookahead Indexer moves smoothly along an S-curve off the critical path onto the dedicated group.
  if (look > 0) {
    const ix = mix(T0+298, T0+64, split);
    const iy = mix(Y_MAIN, Y_DEV, split);
    cell(g, [ix, iy-BH/2, 196, BH], P.purple, P.magenta, '2-Layer Indexer', look*upDim,
      {size:21, labelInk:P.white, glow:10*split*upDim});
    if (split > .1) {
      const [p0, c1, c2, p1] = hCtl([ix+196, iy], [T0+258, Y_MAIN+BH/2+4]);
      g.bezier(p0, c1, c2, p1, P.purple, {st:2.2, a:.75*split*upDim, t:split, arrow:true, dashed:true});
    }
  }
  // Main block 2 slides left as indexer leaves the critical path!
  const m2x = mix(T0+506, T0+262, split);
  cell(g, [m2x, Y_MAIN-BH/2, 272, BH], P.blue, P.cyan, 'Layer n', upA, {size:21});

  // Reclaimed latency bracket on upper track.
  if (lat > 0) {
    const rx0 = m2x+280, rx1 = T0+506+272;
    g.gradRect([rx0, Y_MAIN-BH/2, rx1-rx0, BH], P.green, P.cyan, {a:.22*lat*upDim, line:P.green, st:1.8, glow:8*lat*upDim});
    g.line([rx0+12, Y_MAIN, rx1-12, Y_MAIN], P.green, 2.5, lat*upDim, true);
    ink(g, '−10%', 1390, Y_MAIN-6, 48, lat*upDim, P.green, 'left', 'number', 700);
    ink(g, 'Latency · 端到端延迟', 1536, Y_MAIN-4, 22, lat*upDim, P.white, 'left');
  }
  if (cost > 0) {
    ink(g, '< 2% Throughput Cost · 吞吐损失', 1390, Y_DEV, 23, cost*upDim, P.gloss, 'left');
  }

  // Subtle horizontal divider.
  g.line([120, 422, 1800, 422], P.axis, 1.2, .45*intro);

  // ── Lower Half: Small-Batch Fused TP QK & O GEMMs ──
  const sm = on(b, 'small', 34), dp = on(b, 'dp', 34);
  const norm = on(b, 'norm', 28), rope = on(b, 'rope', 28), fp8 = on(b, 'fp8', 28), kv = on(b, 'kv', 28);
  const qk = on(b, 'qk', 32), out = on(b, 'out', 32), rs = on(b, 'rs', 34), gain = on(b, 'gain', 30);

  if (sm > 0) {
    ink(g, 'Small-Batch TP Decode · 内存受限小批解码融合管线', 120, 464, 26, sm, P.white, 'left');

    // Stage 1: DP -> TP preprocessing overlapped with cross-rank comm.
    const DX = 120, DY = 516, DW = 248;
    if (dp > 0) {
      cell(g, [DX, DY, DW, 46], P.blue, P.cyan, 'Layout + Quant', dp, {size:20});
      cell(g, [DX, DY+66, DW, 46], P.cyan, P.lightCyan, 'Cross-Rank Comm', dp, {size:20});
      ink(g, 'DP → TP Overlap · 重叠', DX+DW/2, DY+142, 22, dp, P.lightCyan);
      // Glowing bezier streams into QK GEMM.
      for (let i = 0; i < 2; i++) {
        const path = hPath([DX+DW, DY+23+i*66], [422, 560+i*42]);
        const [p0, c1, c2, p1] = hCtl([DX+DW, DY+23+i*66], [422, 560+i*42]);
        g.bezier(p0, c1, c2, p1, P.lightCyan, {st:2.5, a:.8*dp, t:dp, arrow:true, glow:6*dp});
        stream(g, f, at(b, 'dp')+i*18, path, 64, 2, P.lightCyan, dp, 5);
      }
    }

    // Stage 2: Fused QK GEMM (clean dark silicon frame + welded 4-stage gradient bar, zero HBM exit).
    const QX = 428, QY = 500, QW = 772, QH = 212;
    g.rect([QX, QY, QW, QH], P.cyan, 2.2, sm, true, false, 12*qk);
    cell(g, [QX+18, QY+16, QW-36, 46], P.blue, P.cyan, 'Fused QK GEMM · 融合 QK 矩阵乘', sm, {size:24, glow:8*qk});
    // Four welded epilogue stages inside QK GEMM.
    const stages = [
      {label:'RMSNorm', zh:'256 维归一', a:norm, c1:P.cyan, c2:P.lightCyan},
      {label:'RoPE', zh:'旋转编码', a:rope, c1:P.lightCyan, c2:P.green},
      {label:'FP8 Quant', zh:'FP8 量化', a:fp8, c1:P.green, c2:P.gold},
      {label:'KV Write', zh:'KV 写入', a:kv, c1:P.gold, c2:P.orange},
    ] as const;
    const sw = (QW-36-36)/4;
    stages.forEach(({label, zh, a, c1, c2}, i) => {
      const sx = QX+18+i*(sw+12), sy = QY+84;
      if (a > 0) {
        cell(g, [sx, sy, sw, 52], c1, c2, label, a, {size:20, glow:6*a});
        ink(g, zh, sx+sw/2, sy+78, 20, a, P.gloss);
      } else {
        g.rect([sx, sy, sw, 52], P.axis, 1.2, .3*sm, false, true);
      }
    });

    // Connecting lane from QK to O GEMM.
    if (out > 0) {
      const [p0, c1, c2, p1] = hCtl([QX+QW, QY+106], [1254, QY+106]);
      g.bezier(p0, c1, c2, p1, P.green, {st:3, a:out, t:out, arrow:true, glow:8*out});
    }

    // Stage 3: Fused O GEMM + Reduce-Scatter (twin-stage welded gradient bar).
    const OX = 1260, OY = 500, OW = 540, OH = 212;
    if (out > 0) {
      g.rect([OX, OY, OW, OH], P.green, 2.2, out, true, false, 12*rs);
      cell(g, [OX+16, OY+44, 234, 76], P.green, P.cyan, 'O GEMM', out, {size:28, glow:8*out});
      if (rs > 0) {
        cell(g, [OX+258, OY+44, 266, 76], P.cyan, P.lightCyan, 'Reduce-Scatter', rs, {size:26, glow:10*rs});
        // Glowing seam welding O GEMM + Reduce-Scatter with zero HBM trip.
        g.line([OX+254, OY+36, OX+254, OY+128], P.gold, 3.5, rs, false, false, false, 12*rs);
        check(g, OX+92, OY+164, 20, P.green, rs);
        ink(g, 'Zero HBM Round Trip · 省去显存往返', OX+118, OY+164, 22, rs, P.green, 'left');
      }
    }

    // Bottom readout: -8% End-to-End Latency.
    if (gain > 0) {
      g.line([120, 756, 1790, 756], P.axis, 1.2, .45*gain);
      ink(g, 'Eliminated Intermediate HBM Traffic · 彻底消除中间显存往返', 120, 810, 26, gain, P.gloss, 'left');
      ink(g, '−8%', 1360, 808, 52, gain, P.green, 'left', 'number', 700);
      ink(g, 'End-to-End Latency · 延迟再降', 1480, 810, 26, gain, P.white, 'left');
    }
  }
};
