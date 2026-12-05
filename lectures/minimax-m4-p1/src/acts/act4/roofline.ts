// Act 4.1–4.3: the roofline myth, Eq 11–12 (G = 128) and Eq 13 (the SFU wall, d_h = 256).
import {Clock, Stage, P, along, at, check, clamp, ink, mix, on, ramp, roofline, roofX, roofY, trace,
  type Roof, type XY} from './kit';

// ── 4.1 ─────────────────────────────────────────────────────────────────────
const R1:Roof = {box:[230, 200, 830, 520], ridge:.55};
const CHIPS:[cue:string, text:string, color:string][] = [
  ['sparsity', 'Fewer FLOPs · 有效算力下降', P.gloss],
  ['latency', 'Memory Traffic → Latency · 耗时看流量', P.lightCyan],
  ['weak', 'Low KV Reuse · 复用不足拖垮强度', P.coral],
  ['mma', 'MMA Tile Padding · 瓦片填充浪费', P.orange],
  ['masking', 'Masking Overhead · 掩码开销', P.magenta],
];
const KNOBS:[cue:string, segs:string, color:string][] = [
  ['ratio', 'G = H_q / H_kv · 头比', P.cyan],
  ['head', 'd_h · 头维度', P.lightCyan],
  ['shared', 'Traversal · 反向遍历', P.green],
  ['block', 'B_k · KV 块大小', P.gold],
];
export function knobRow(g:Stage, a:number, lit:(i:number) => number) {
  KNOBS.forEach(([, s, c], i) => {
    const x = 230+i*390, l = lit(i);
    g.rect([x, 800, 366, 72], P.axis, 1.5, a*(1-l), false, true);
    g.glass([x, 800, 366, 72], c, .42*l*a);
    ink(g, s, x+183, 836, 26, a*mix(.4, 1, l), P.white);
  });
}
export function myth(g:Stage, b:Clock) {
  const f = b.frame;
  // Chapter card.
  const card = ramp(f, 0, 30)*(1-ramp(f, 250, 45));
  ink(g, 'Act 4 · 第 4 幕', 960, 330, 40, card, P.gold);
  g.line([660, 380, 1260, 380], P.gold, 2, card);
  ink(g, 'MSA2 Hardware Roofline & 4 KiB SSD Alignment', 960, 440, 50, card);
  ink(g, 'MSA2 硬件 Roofline 与 4 KiB SSD 页对齐', 960, 514, 40, card, P.gloss);
  ink(g, 'MiniMax-M4 §3.1 · pp. 11–14', 960, 590, 24, card*on(b, 'section'), P.gloss, 'center', 'source');
  // The roofline plane.
  const axes = ramp(f, 280, 40), draw = ramp(f, 300, 70);
  roofline(g, R1, axes, draw, ramp(f, 340, 60));
  const rx = roofX(R1, R1.ridge), ry = roofY(R1, R1.ridge);
  ink(g, 'Compute Roof · 算力平台', (rx+1060)/2, ry-36, 24, ramp(f, 360, 40), P.green);
  const slope = on(b, 'slope');
  ink(g, 'Memory-Bound Slope · 内存带宽受限', 300, 678, 21, ramp(f, 360, 40)*mix(.6, 1, slope), P.coral, 'left');
  // Dense attention sits under the roof; the naive sparse point slides into the slope.
  const dense:XY = [roofX(R1, .8), ry+22];
  const sparse:XY = [roofX(R1, .2), roofY(R1, .2)+22];
  const path:XY[] = [dense, [rx, ry+22], sparse];
  const d = ramp(f, 330, 30);
  g.dot(dense[0], dense[1], 11, P.gloss, d, true);
  ink(g, 'Dense · 稠密注意力', dense[0], dense[1]+50, 24, d, P.gloss);
  const sel = on(b, 'selecting'), slide = ramp(f, at(b, 'weak'), at(b, 'slope')+40-at(b, 'weak'));
  const [sx, sy] = along(path, slide);
  g.line([R1.box[0], dense[1], dense[0]-14, dense[1]], P.gloss, 1.5, .55*d, false, true);
  g.line([R1.box[0], sy, sx-14, sy], P.coral, 1.5, .7*slide, false, true);
  g.dot(sx, sy, 15, P.gold, .3*sel*(1-slide));
  g.dot(sx, sy, 11, P.gold, sel, true);
  ink(g, 'Naive Sparse · 朴素稀疏', sparse[0]+29, sparse[1]+48, 21, ramp(f, at(b, 'slope'), 30), P.gold, 'left');
  // Throughput falls: an arrow down the y axis.
  g.line([200, dense[1], 200, sy-4], P.coral, 3, slide, true);
  // Right column: the claim and the reasons.
  ink(g, '选得少不等于更快', 1475, 206, 36, sel, P.gold);
  ink(g, 'Fewer Tokens ≠ Faster', 1475, 258, 30, sel);
  CHIPS.forEach(([cue, s, c], i) => {
    const a = on(b, cue), y = 304+84*i;
    g.glass([1175, y, 600, 64], c, .4*a);
    ink(g, s, 1475, y+32, 26, a);
  });
  // The four hardware knobs MSA2 calibrates, lit in the order they are named.
  const row = on(b, 'msa2');
  knobRow(g, row, i => on(b, ['ratio', 'head', 'shared', 'block'][i]));
}

// ── 4.2 ─────────────────────────────────────────────────────────────────────
const LX = 150;
export function intensity(g:Stage, b:Clock) {
  const f = b.frame;
  ink(g, 'G = H_q / H_kv', LX, 200, 40, b.intro(.45), P.gold, 'left');
  ink(g, '查询头 / 键值头 · Q-to-KV Head Ratio', 525, 200, 26, on(b, 'ratio'), P.gloss, 'left');
  const legend:[string, string, number][] = [['seq', 'N · 序列长度', LX], ['blocks', 'k × B_k · 选中词元', 410], ['dims', 'd_k, d_v · 键/值维度', 740]];
  legend.forEach(([cue, s, x]) => ink(g, s, x, 286, 26, on(b, cue), P.white, 'left'));
  // Eq 11 and Eq 12.
  const e11 = on(b, 'eq11'), e12 = on(b, 'eq12'), dom = on(b, 'dominate'), simp = on(b, 'simplify', 40);
  g.line([LX-26, 352, LX-26, 540], P.axis, 2, e11, false, true);
  ink(g, 'Eq 11', LX, 390, 24, e11, P.gloss, 'left');
  ink(g, 'F_MMA = 2 H_q', 260, 390, 35, e11, P.white, 'left');
  ink(g, 'N k B_k', 576, 390, 35, e11, P.lightCyan, 'left');
  ink(g, '(d_k + d_v)', 747, 390, 35, e11, P.white, 'left');
  ink(g, 'Eq 12', LX, 500, 24, e12, P.gloss, 'left');
  ink(g, 'IO = H_q N (s_Q + s_O)', 260, 500, 32, e12*mix(1,.45,dom), P.white, 'left');
  ink(g, '+ H_kv', 670, 500, 32, e12, P.white, 'left');
  ink(g, 'N k B_k', 810, 500, 32, e12, P.lightCyan, 'left');
  ink(g, 's_KV', 964, 500, 32, e12, P.white, 'left');
  // Highlight the repeated factor under both equations as it cancels from the ratio.
  for (const [x,y,w] of [[576,433,129],[810,543,118]]) {
    g.line([x,y,x+w*simp,y], P.gold, 3, simp);
  }
  ink(g, 'Rows Reuse 1 KV Read · 行维打包复用', 650, 556, 22, on(b, 'rows')*(1-dom), P.lightCyan, 'left');
  const res = on(b, 'result', 36);
  g.glass([LX, 600, 930, 130], P.gold, .3*res);
  ink(g, 'F_MMA / IO ≈ 2 G (d_k + d_v) / s_KV', LX+465, 665, 44, res, P.gold);
  ink(g, 'Intensity ∝ G · 算术强度随头比线性增长', LX+465, 780, 26, on(b, 'result', 50), P.gloss);
  // Right: one MMA tile, rows = query heads sharing one KV head.
  const TX = 1240, TY = 230, TW = 500, TH = 384, BANDS = 16;
  const tile = ramp(f, at(b, 'ratio'), 40);
  ink(g, 'MMA Tile · 矩阵乘瓦片', TX+TW/2, 186, 28, tile);
  const grow = ramp(f, at(b, 'setting'), at(b, 'g128')+70-at(b, 'setting'));
  const G = Math.pow(2, mix(4, 7, grow)), fill = G/128;
  const bh = TH/BANDS;
  for (let i = 0; i < BANDS; i++) {
    const lit = clamp(fill*BANDS-i);
    if (lit > 0) g.data([TX+6, TY+i*bh+3, (TW-12)*lit, bh-6], P.gold, .85*tile);
  }
  g.rect([TX, TY, TW, TH], P.white, 2, tile, true);
  const pad = tile*clamp(1-fill*1.15);
  g.rect([TX+6, TY+TH*fill+3, TW-12, TH*(1-fill)-6], P.coral, 1.5, .8*pad, false, true);
  ink(g, 'Padding · 填充浪费', TX+TW/2, TY+TH*(1+fill)/2, 26, pad*clamp((1-fill)*3-.4), P.coral);
  ink(g, 'Rows = G Query Heads · 行 = G 个查询头', TX+TW/2, 650, 22, tile, P.gloss);
  // Slider: G = 16 → 128 in powers of two.
  const SX0 = 1290, SX1 = 1690;
  g.line([SX0, 700, SX1, 700], P.axis, 3, tile);
  [16, 32, 64, 128].forEach((v, i) => {
    const x = mix(SX0, SX1, i/3);
    g.line([x, 690, x, 710], P.white, 1.5, tile);
    ink(g, String(v), x, 746, 22, tile, v === 128 ? P.gold : P.gloss, 'center', 'number');
  });
  const kx = mix(SX0, SX1, (Math.log2(G)-4)/3);
  g.dot(kx, 700, 11, P.gold, tile, true);
  const shown = [16, 32, 64, 128].filter(v => G >= v*.999).at(-1) ?? 16;
  ink(g, 'G = '+String(shown), TX+TW/2, 790, 40, tile*on(b, 'setting'), P.gold, 'center', 'number');
  const zero = on(b, 'padding');
  check(g, 1400, 846, 22, P.green, zero);
  ink(g, 'Zero Padding · 零填充', 1444, 846, 26, zero, P.green, 'left');
}

// ── 4.3 ─────────────────────────────────────────────────────────────────────
export function sfuWall(g:Stage, b:Clock) {
  const f = b.frame;
  // Left: asymmetric hardware scaling (Zadouri et al., 2026). Shapes only, no invented values.
  const CX = 170, CY = 200, CW = 680, CH = 330;
  const ax = ramp(f, at(b, 'matrix')-20, 40);
  g.line([CX, CY+CH, CX+CW, CY+CH], P.white, 2, ax, false, true);
  g.line([CX, CY+CH, CX, CY-10], P.white, 2, ax, false, true);
  ink(g, 'GPU Generations · 硬件世代', CX+CW/2, CY+CH+36, 22, ax, P.gloss);
  ink(g, 'Throughput · 吞吐', CX, CY-45, 22, ax, P.gloss, 'left');
  const mma:XY[] = [], sfu:XY[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i/40;
    mma.push([CX+CW*u, CY+CH-CH*.92*(Math.exp(3*u)-1)/(Math.exp(3)-1)]);
    sfu.push([CX+CW*u, CY+CH-CH*.2*u]);
  }
  const grow = ramp(f, at(b, 'matrix'), 120), low = on(b, 'lowprec', 40);
  g.path(trace(mma, grow), P.cyan, 4, grow > 0 ? 1 : 0, true);
  g.path(trace(sfu, grow), P.coral, 4, grow > 0 ? 1 : 0, true);
  ink(g, 'Tensor Core / MMA', CX+CW-250, CY+30, 24, grow, P.cyan, 'right');
  ink(g, 'SFU exp()', CX+CW-20, CY+CH-96, 24, grow, P.coral, 'right');
  // The gap widening under FP8/FP4.
  const gx = CX+CW+30, top = mma[40][1], bot = sfu[40][1];
  g.line([gx, bot-6, gx, mix(bot-6, top+6, low)], P.gold, 2.5, low, true);
  ink(g, 'FP8 / FP4', gx-239, CY+102, 22, low, P.gold, 'right');
  ink(g, 'Zadouri et al., 2026', CX+CW, CY+CH+36, 18, ax, P.gloss, 'right', 'source');
  // Right: Eq 13.
  const e = on(b, 'eq13'), r = on(b, 'ratio', 36);
  g.glass([1010, 200, 770, 330], P.purple, .3*e);
  ink(g, 'Eq 13', 1040, 236, 24, e, P.gloss, 'left');
  ink(g, 'N_exp = H_q N k B_k', 1395, 320, 40, on(b, 'flops'), P.white);
  ink(g, 'F_MMA / N_exp = 2 (d_k + d_v)', 1395, 420, 44, r, P.gold);
  ink(g, 'Softmax Shifts the Bottleneck · 瓶颈转向指数', 1395, 492, 22, on(b, 'softmax')*e, P.gloss);
  // Bottom: the d_h trade-off slider on a log2 scale, 64 → 512.
  const S0 = 300, S1 = 1620, SY = 770, s = on(b, 'head', 40);
  const xOf = (v:number) => mix(S0, S1, (Math.log2(v)-6)/3);
  g.line([S0, SY, S1, SY], P.axis, 3, s);
  [64, 128, 256, 512].forEach(v => {
    g.line([xOf(v), SY-10, xOf(v), SY+10], P.white, 1.5, s);
    ink(g, String(v), xOf(v), SY+42, 22, s, v === 256 ? P.gold : P.gloss, 'center', 'number');
  });
  ink(g, 'd_h', S0-30, SY, 30, b.intro(.45), P.white, 'right');
  // Exponential pressure falls with d_h; on-chip pressure rises; their sum bottoms out at 256.
  const curves = on(b, 'wider', 60);
  const exp:XY[] = [], chip:XY[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = i/48, x = mix(S0, S1, u);
    exp.push([x, SY-26-90*Math.pow(1-u, 1.6)]);
    chip.push([x, SY-26-90*Math.pow(u, 3.2)]);
  }
  g.path(trace(exp, curves), P.coral, 3, curves > 0 ? 1 : 0, true);
  g.path(trace(chip, ramp(f, at(b, 'backward'), 90)), P.orange, 3, f > at(b, 'backward') ? 1 : 0, true);
  ink(g, 'SFU Softmax Wall · 指数墙', S0, 610, 24, curves, P.coral, 'left');
  ink(g, 'On-Chip Overflow · 片上缓存爆仓', S1, 610, 24, on(b, 'backward'), P.orange, 'right');
  // Pointer: drifts wide (oversized), then settles at 256.
  const wide = ramp(f, at(b, 'wider'), 200), back = ramp(f, at(b, 'shrink'), 120), settle = ramp(f, at(b, 'setting'), 90);
  const pos = mix(mix(mix(6.3, 8.8, wide), 8.8, back), 8, settle);
  const px = mix(S0, S1, (pos-6)/3), pa = s*on(b, 'sfu');
  g.line([px, SY-118, px, SY-14], P.gold, 2.5, pa, false, true);
  g.dot(px, SY, 12, P.gold, pa, true);
  ink(g, 'd_h = 256 · 双向甜点', xOf(256), 858, 30, on(b, 'setting', 40)*clamp(settle*2), P.gold);
}
