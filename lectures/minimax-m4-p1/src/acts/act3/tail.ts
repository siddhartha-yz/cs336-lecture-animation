// Act 3.10–3.12: unified QAT precision lanes, 5-layer gradient-decoupled DSpark + YaRN, and the 3D silicon bridge to Act 4.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, col, cross, cycle, dimTo, hCtl, hPath, ink, intervals, lin, mix, mono,
  off, on, packet, ramp, strike, tex, trace, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 3.10 ────────────────────────────────────────────────────────────────────
// Unified 1M → SFT → RL → Serving QAT precision flow across three operator lanes.
const STAGES = [
  {name:'1M Mid-Training · 1M 中训', cue:'m1'},
  {name:'SFT · 微调', cue:'training'},
  {name:'RL Rollouts · RL 采样', cue:'rl'},
  {name:'Serving · 线上推理', cue:'serving'},
] as const;

export function precision(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  g.camera(mix(1, 1.02, ramp(f, at(b, 'moe'), 1400)), 0, 0, [960, 450]);

  // Top header + Part-3 timeline interval bar (1M → SFT → RL → Serving).
  ink(g, 'Quantization-Aware Training · 量化感知训练', 160, 52, 30, base, P.white, 'left');
  ink(g, '1M → SFT → RL → Serving · 全链路一致精度', 1760, 52, 24, on(b, 'qat', 30), P.green, 'right');

  const tlX = 160, tlW = 1600, tlY = 128, tlH = 34, cellW = tlW/4;
  intervals(g, [tlX, tlY, tlW, tlH], 4, base, {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.28, glow:10,
    lit:i => {
      const c = i === 0 ? 'm1' : i === 1 ? 'training' : i === 2 ? 'rl' : 'serving';
      return Math.max(on(b, c, 32), on(b, 'm1', 50)*ramp(f, at(b, 'm1')+18*i, 36));
    },
  });
  STAGES.forEach(({name, cue}, i) => {
    const cx = tlX+(i+.5)*cellW;
    const lit = Math.max(on(b, cue, 28), on(b, 'm1', 40)*ramp(f, at(b, 'm1')+18*i, 36));
    ink(g, name, cx, 102, 22, base*dimTo(lit, .42), lit > .5 ? P.white : P.gloss);
  });
  // Glowing sweep rail along the bottom edge of the timeline.
  const sweep = on(b, 'm1', 72);
  g.path(trace([[tlX, tlY+tlH+4], [tlX+tlW, tlY+tlH+4]], sweep), P.gold, 3, base*sweep, true, false, 10);

  // Focus envelopes for the three operator lanes: dim context while inactive, bright when spotlighted.
  const f1 = dimTo(on(b, 'moe', 30)*off(b, 'attn', 40)+on(b, 'selection', 40), .38)*on(b, 'moe', 32);
  const f2 = dimTo(on(b, 'attn', 30)*off(b, 'indexer', 40)+on(b, 'selection', 40), .38)*on(b, 'attn', 32);
  const f3 = on(b, 'indexer', 32);

  // Subtle horizontal guide dividers from the start so the stage feels anchored.
  for (const y of [394, 610]) {
    g.line([140, y, 1780, y], P.axis, 1, .28*base, false, false, true);
  }

  // ── Lane 1 (y ≈ 296): Routed MoE Experts · 1D Block-Scaled FP4 → BF16 Bwd ──
  const l1 = Math.max(.22*base, f1);
  g.data([140, 240, 6, 118], P.gold, l1, 10*f1);
  ink(g, 'Routed MoE Experts', 164, 260, 28, l1, P.white, 'left');
  ink(g, '路由专家线性层', 164, 302, 22, l1, P.gloss, 'left');
  tex(g, col(P.gold, '\\text{FP4}'), 164, 346, 26, {align:'left', a:on(b, 'fp4', 24)*l1, write:on(b, 'fp4', 36)});

  // 1D block-scaled cells that fuse + pack smoothly on `pack`.
  const b1d = on(b, 'block1d', 32), packed = on(b, 'pack', 52);
  const blockW = mix(340, 236, packed), blockX = 480;
  intervals(g, [blockX, 264, blockW, 44], 8, l1*b1d, {
    c1:P.orange, c2:P.gold, hi1:P.gold, hi2:P.yellow, base:.38, glow:10,
    lit:i => on(b, 'fp4', 24)*ramp(f, at(b, 'fp4')+5*i, 24),
  });
  ink(g, '1D Block-Scaled FP4', blockX+blockW/2, 234, 22, l1*on(b, 'fp4', 24), P.gold);
  // Shared per-token scale bracket + packing badge.
  const fus = on(b, 'fusing', 30);
  g.path([[blockX, 316], [blockX, 324], [blockX+blockW, 324], [blockX+blockW, 316]], P.gold, 2, l1*fus);
  ink(g, 'Fused Scale + Pack · 融合缩放打包', blockX+170, 352, 21, l1*fus, P.white);
  // Randomized Hadamard struck cleanly.
  const had = on(b, 'had', 28);
  ink(g, 'Randomized Hadamard', 870, 234, 21, l1*had, P.gloss, 'left');
  strike(g, 868, 1084, 234, on(b, 'had', 36), l1*had*.9, P.coral);
  cross(g, 1106, 234, 9, P.coral, l1*had, on(b, 'had', 36));

  // Forward FP4 bezier ribbon + Backward BF16 dequant return curve.
  const fwd1 = hPath([blockX+blockW+12, 286], [1230, 270]);
  const [f1a, f1b, f1c, f1d] = hCtl([blockX+blockW+12, 286], [1230, 270]);
  g.bezier(f1a, f1b, f1c, f1d, P.gold, {st:3, a:.85*l1*on(b, 'pts', 30), t:on(b, 'pts', 42), arrow:true, glow:8*f1});
  for (let k = 0; k < 2; k++) packet(g, fwd1, cycle(f, 88, k/2), P.gold, l1*on(b, 'pack', 30), 6);

  const bwd1 = on(b, 'bf16', 32), deq1 = on(b, 'deq', 36);
  const bwd1Path = hPath([1230, 312], [blockX+blockW+12, 304]);
  const [r1a, r1b, r1c, r1d] = hCtl([1230, 312], [blockX+blockW+12, 304]);
  g.bezier(r1a, r1b, r1c, r1d, P.lightCyan, {st:2.5, a:.85*l1*bwd1, t:on(b, 'bwd', 42), arrow:true, dashed:true, glow:6*f1});
  packet(g, bwd1Path, cycle(f, 96, .2), P.lightCyan, l1*deq1, 6);

  // Right endpoint: BF16 backward GEMM with colour-linked LaTeX (accent bar + glow rule, no card box).
  g.data([1252, 260, 5, 56], P.lightCyan, l1*bwd1, 8*f1*bwd1);
  tex(g, `${col(P.gold, '\\text{FP4}')} \\xrightarrow{\\text{dequant}} ${col(P.lightCyan, '\\text{BF16}')}\\;\\text{Bwd GEMM}`,
    1274, 288, 26, {align:'left', a:l1*bwd1, write:on(b, 'bf16', 44)});
  g.line([1274, 322, 1756, 322], P.lightCyan, 1.5, .55*l1*deq1, false, true);
  ink(g, '反量化操作数跑 BF16 反向矩阵乘', 1274, 352, 21, l1*deq1, P.gloss, 'left');

  // ── Lane 2 (y ≈ 512): Attention & Shared Experts · FP8 + Unscaled E4M3 ────
  const l2 = Math.max(.18*base, f2);
  g.data([140, 454, 6, 120], P.cyan, l2, 10*f2);
  ink(g, 'Attention & Shared', 164, 474, 28, l2, P.white, 'left');
  ink(g, '注意力投影与共享专家', 164, 516, 22, l2, P.gloss, 'left');
  tex(g, col(P.cyan, '\\text{FP8}'), 164, 560, 26, {align:'left', a:on(b, 'fp8', 24)*l2, write:on(b, 'fp8', 36)});

  // Upper sub-bar: Attention & Shared FP8; lower sub-bar: Sparse Attention Unscaled FP8 E4M3.
  const fp8 = on(b, 'fp8', 30), sp = on(b, 'sparse', 30), e4 = on(b, 'e4m3', 32);
  intervals(g, [480, 456, 310, 34], 6, l2*fp8, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.lightCyan, base:.34, glow:8,
    lit:i => on(b, 'shared', 24)*ramp(f, at(b, 'fp8')+6*i, 24),
  });
  ink(g, 'Proj & Shared · FP8', 635, 434, 21, l2*fp8, P.lightCyan);

  intervals(g, [480, 514, 360, 40], 6, l2*sp, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.3, glow:12,
    lit:i => e4*ramp(f, at(b, 'e4m3')+7*i, 24),
  });
  ink(g, 'Unscaled FP8 E4M3 · 无块缩放稀疏注意', 660, 578, 21, l2*on(b, 'unscaled', 28), P.cyan);

  // Forward + Replay bezier lanes into probability gradient P.
  const rep = on(b, 'replays', 36), prb = on(b, 'prob', 32);
  const fwd2 = hPath([852, 522], [1230, 488]);
  const [f2a, f2b, f2c, f2d] = hCtl([852, 522], [1230, 488]);
  g.bezier(f2a, f2b, f2c, f2d, P.cyan, {st:3, a:.85*l2*e4, t:on(b, 'e4m3', 42), arrow:true, glow:8*f2});
  packet(g, fwd2, cycle(f, 84, .1), P.cyan, l2*e4, 6);

  const rplPath = hPath([1230, 534], [852, 544]);
  const [r2a, r2b, r2c, r2d] = hCtl([1230, 534], [852, 544]);
  g.bezier(r2a, r2b, r2c, r2d, P.lightCyan, {st:2.5, a:.9*l2*rep, t:on(b, 'fscale', 42), arrow:true, dashed:true, glow:8*f2});
  for (let k = 0; k < 2; k++) packet(g, rplPath, cycle(f, 92, k/2), P.lightCyan, l2*on(b, 'round', 28), 6);

  g.data([1252, 474, 5, 56], P.cyan, l2*rep, 8*f2*prb);
  tex(g, `\\text{Replay Scale + Round} \\to ${col(P.cyan, 'P')}`, 1274, 502, 26,
    {align:'left', a:l2*rep, write:on(b, 'replays', 48), glow:8*prb});
  g.line([1274, 536, 1756, 536], P.cyan, 1.5, .55*l2*prb, false, true);
  ink(g, '反向重放缩放与舍入重构概率 P', 1274, 566, 21, l2*prb, P.gloss, 'left');

  // ── Lane 3 (y ≈ 728): Indexer Q & K · Block-Scaled FP4 → BF16 Scoring ─────
  const l3 = Math.max(.14*base, f3);
  g.data([140, 670, 6, 120], P.purple, l3, 10*f3);
  ink(g, 'Indexer Q & K', 164, 690, 28, l3, P.white, 'left');
  ink(g, '索引器查询与键', 164, 732, 22, l3, P.gloss, 'left');
  tex(g, `${col(P.purple, 'Q_{I}, K_{I}')}`, 164, 776, 26, {align:'left', a:on(b, 'keys', 24)*l3, write:on(b, 'keys', 36)});

  // Q/K input strip → quantize to FP4 → dequantize to BF16 scoring → sparse block selection.
  const qk = on(b, 'keys', 28), fp4q = on(b, 'fp4q', 32), sc = on(b, 'score', 32), sel = on(b, 'selection', 32);
  intervals(g, [480, 696, 180, 42], 4, l3*qk, {
    c1:P.purple, c2:P.magenta, hi1:P.purple, hi2:P.pink, base:.36, glow:8,
    lit:i => qk*ramp(f, at(b, 'keys')+5*i, 20),
  });
  ink(g, 'Index Q, K', 570, 668, 21, l3*qk, P.purple);

  const qLane = hPath([670, 717], [770, 717]);
  g.line([670, 717, mix(670, 770, fp4q), 717], P.gold, 3, l3*fp4q, fp4q > .95, false, false, 8*f3);
  packet(g, qLane, cycle(f, 64, 0), P.gold, l3*fp4q, 5.5);

  // FP4 quantized block.
  intervals(g, [782, 696, 210, 42], 4, l3*fp4q, {
    c1:P.orange, c2:P.gold, hi1:P.gold, hi2:P.yellow, base:.36, glow:10,
    lit:i => fp4q*ramp(f, at(b, 'fp4q')+6*i, 20),
  });
  ink(g, 'Block-Scaled FP4', 887, 668, 21, l3*on(b, 'bs', 28), P.gold);

  // Dequant → BF16 scoring bezier.
  const dLane = hPath([1004, 717], [1166, 717]);
  const [d3a, d3b, d3c, d3d] = hCtl([1004, 717], [1166, 717]);
  g.bezier(d3a, d3b, d3c, d3d, P.lightCyan, {st:3, a:.9*l3*sc, t:sc, arrow:true, glow:8*f3});
  packet(g, dLane, cycle(f, 70, .3), P.lightCyan, l3*sc, 6);
  tex(g, `${col(P.gold, '\\text{FP4}')} \\to ${col(P.lightCyan, '\\text{BF16}')}`, 1085, 670, 24, {a:l3*sc, write:on(b, 'score', 40)});

  // BF16 scoring slab (bright gradient + crisp black bold ink) → sparse block selection strip.
  g.gradRect([1178, 694, 180, 46], P.cyan, P.lightCyan, {a:.88*l3*sc, line:P.white, st:1.4, glow:8*f3*sc});
  ink(g, 'BF16 Score', 1268, 717, 22, l3*sc, P.bg, 'center', 'anchor', 700);

  const sLane = hPath([1368, 717], [1428, 717]);
  g.line([1368, 717, mix(1368, 1428, sel), 717], P.green, 3, l3*sel, sel > .95, false, false, 8*f3);
  packet(g, sLane, cycle(f, 60, .5), P.green, l3*sel, 5.5);

  const topIdx = new Set([1, 4, 6]);
  intervals(g, [1440, 696, 320, 42], 8, l3*sel, {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.22, glow:14,
    lit:i => topIdx.has(i) ? sel*ramp(f, at(b, 'selection')+8*i, 24) : 0,
  });
  ink(g, 'Adapts to Quant Error · 选块适应量化误差', 1600, 768, 21, l3*on(b, 'qerr', 30), P.green);

  ink(g, 'MiniMax-M4 · §2.4.2 (pp. 10–11)', 1760, 856, 18, base, P.gloss, 'right', 'source');
}

// ── 3.11 ────────────────────────────────────────────────────────────────────
// Left: single MTP → 5-layer dense DSpark with a coral Stop-Grad valve.
// Right: unified 1D RoPE + YaRN frequency rescaling (no temp scaling), constant 2,048 MSA2 tokens.
export function dspark(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  const leftFocus = dimTo(1-on(b, 'text', 45), .55);
  const rightFocus = dimTo(on(b, 'text', 45), .45);

  // Subtle vertical stage divider.
  g.line([960, 118, 960, 822], P.axis, 1.5, .45*base, false, false, true);

  // ── LEFT STAGE: Draft Model (x ∈ [110, 910]) ──────────────────────────────
  ink(g, 'Draft Model · 草稿模型', 510, 74, 32, base*leftFocus, P.white);

  // Two-phase interval pill: Pre-Training → 1M → Post-Training.
  const preOn = on(b, 'pre', 28), m1On = on(b, 'm1', 32);
  intervals(g, [170, 120, 680, 34], 2, base*leftFocus, {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.26, glow:10,
    lit:i => i === 0 ? preOn*(1-m1On*.65) : m1On,
  });
  const preAct = preOn*(1-m1On);
  const preA = base*mix(.48, 1, preAct*leftFocus);
  ink(g, 'Pre-Training · 预训练', 340, 176, 21, preA*(1-preAct), P.gloss);
  ink(g, 'Pre-Training · 预训练', 340, 176, 21, preA*preAct, P.lightCyan);
  const postAct = m1On;
  const postA = base*mix(.48, 1, postAct*leftFocus);
  ink(g, '1M → Post-Training · 后训练', 680, 176, 21, postA*(1-postAct), P.gloss);
  ink(g, '1M → Post-Training · 后训练', 680, 176, 21, postA*postAct, P.green);

  // M4 Backbone column (gradient slab with subtle layer ribs).
  const bbX = 148, bbY = 256, bbW = 196, bbH = 384;
  const unp = on(b, 'unpert', 36);
  g.gradRect([bbX, bbY, bbW, bbH], P.blue, P.cyan, {dir:'y', a:.44*base*leftFocus, line:P.lightCyan, st:1.8, glow:8*leftFocus});
  for (let i = 1; i < 8; i++) g.line([bbX+10, bbY+i*bbH/8, bbX+bbW-10, bbY+i*bbH/8], P.white, 1, .22*base*leftFocus);
  // Calm emerald shield when gradient isolation keeps backbone unperturbed.
  g.rect([bbX-6, bbY-6, bbW+12, bbH+12], P.green, 3, unp*leftFocus, true, false, 16*unp);
  ink(g, 'M4 Backbone', bbX+bbW/2, bbY-26, 26, base*leftFocus, P.white);
  ink(g, '主干模型', bbX+bbW/2, bbY+bbH+28, 22, base*leftFocus, P.gloss);
  ink(g, 'Unperturbed · 表征稳定', bbX+bbW/2, bbY+bbH+72, 22, unp*leftFocus, P.green);

  // Forward hidden-state lane (Backbone → Draft).
  const fwdLane = hPath([bbX+bbW+10, 366], [596, 366]);
  const mtpA = on(b, 'mtp', 30);
  const [fa, fb, fc, fd] = hCtl([bbX+bbW+10, 366], [596, 366]);
  g.bezier(fa, fb, fc, fd, P.cyan, {st:3.2, a:.9*leftFocus*Math.max(.28*base, mtpA), t:Math.max(.25*base, mtpA), arrow:true, glow:10*leftFocus});
  ink(g, 'Forward · 隐藏状态', 470, 334, 21, leftFocus*mtpA, P.lightCyan);
  for (let k = 0; k < 2; k++) packet(g, fwdLane, cycle(f, 80, k/2), P.cyan, leftFocus*mtpA, 6);

  // Phase 1: Single 1-Step MTP (fades cleanly into 5-Layer DSpark on `replaces`).
  const early = off(b, 'replaces', 36), mtpShow = mtpA*early*leftFocus;
  if (mtpShow > .005) {
    g.gradRect([608, 392, 264, 96], P.blue, P.lightCyan, {a:.9*mtpShow, line:P.white, st:1.8, glow:12*mtpShow});
    ink(g, '1-Step MTP', 740, 440, 28, mtpShow, P.bg, 'center', 'anchor', 700);
    ink(g, '单步多词元预测', 740, 520, 22, mtpShow, P.lightCyan);
    // Open joint backward lane during pre-training.
    const jnt = on(b, 'jointly', 32)*early*leftFocus;
    const jLane = hPath([596, 514], [bbX+bbW+10, 514]);
    const [ja, jb, jc, jd] = hCtl([596, 514], [bbX+bbW+10, 514]);
    g.bezier(ja, jb, jc, jd, P.lightCyan, {st:3, a:.9*jnt, t:on(b, 'jointly', 40), arrow:true, glow:8});
    for (let k = 0; k < 2; k++) packet(g, jLane, cycle(f, 84, k/2), P.lightCyan, jnt, 6);
    ink(g, 'Joint Gradients · 联合训练加速收敛', 510, 774, 24, on(b, 'conv', 30)*early*leftFocus, P.lightCyan);
  }

  // Phase 2: 5-Layer Dense DSpark stack (green → cyan gradient slabs).
  const ds = on(b, 'five', 34)*leftFocus;
  if (ds > .005) {
    ink(g, '5-Layer Dense DSpark', 740, 230, 26, on(b, 'dspark', 28)*leftFocus, P.green);
    for (let i = 0; i < 5; i++) {
      const a = ramp(f, at(b, 'five')+10*i, 28)*leftFocus;
      const y = 278+i*66;
      g.gradRect([608, y, 264, 46], P.green, P.cyan, {a:.88*a, line:P.white, st:1.5, glow:10*a});
      mono(g, `DSpark L${i+1}`, 740, y+23, 21, a, P.bg);
    }
    ink(g, '5 层稠密草稿模型', 740, 626, 22, on(b, 'dspark', 28)*leftFocus, P.gloss);
  }

  // Coral Stop-Grad Valve on the backward lane (DSpark → valve blocked, zero grad to Backbone).
  const gr = on(b, 'grads', 30)*leftFocus, valve = on(b, 'never', 30)*leftFocus;
  if (gr > .005) {
    const vX = 472, vY = 514;
    // Active coral gradient lane coming out of DSpark up to the valve.
    const rSeg = hPath([596, vY], [vX+14, vY]);
    g.line([596, vY, mix(596, vX+14, gr), vY], P.coral, 3.5, gr, false, true, false, 10*gr);
    // Dead dashed segment from valve to backbone (zero gradient passes).
    g.line([vX-16, vY, bbX+bbW+10, vY], P.axis, 2, .5*valve, false, false, true);
    // Travelling coral gradient packets that terminate cleanly at the valve.
    for (let k = 0; k < 2; k++) packet(g, rSeg, cycle(f, 76, k/2), P.coral, on(b, 'backprop', 28)*leftFocus, 6);
    // Mechanical double-wall stop-grad gate.
    g.line([vX+4, vY-42, vX+4, vY+42], P.coral, 5, valve, false, true, false, 14*valve);
    g.line([vX-6, vY-32, vX-6, vY+32], P.coral, 2.5, .75*valve);
    cross(g, vX-28, vY, 10, P.coral, valve, on(b, 'backprop', 32));
    tex(g, `${col(P.coral, '\\nabla_{\\text{backbone}} = 0')}`, 472, 588, 28,
      {a:valve, write:on(b, 'never', 44), glow:8*valve});
    ink(g, 'Stop-Grad · 梯度隔离', 472, 636, 22, valve, P.coral);
    ink(g, '梯度解耦 · 主干表征零扰动', 510, 774, 24, unp*leftFocus, P.green);
  }

  // ── RIGHT STAGE: Unified 1D RoPE + YaRN (x ∈ [1010, 1820]) ───────────────
  const rBase = Math.max(.24*base, on(b, 'positional', 32))*rightFocus;
  ink(g, 'Position Encoding · 位置编码', 1415, 74, 32, rBase, P.white);

  // Unified interleaved Text + Vision token bar.
  const uni = on(b, 'unified', 32)*rightFocus;
  const tokKinds = [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0];
  intervals(g, [1040, 120, 740, 34], 12, Math.max(.3*rBase, on(b, 'text', 30)*rightFocus), {
    c1:P.blue, c2:P.purple, hi1:P.gold, hi2:P.orange, base:.32, glow:10,
    lit:i => tokKinds[i] ? on(b, 'text', 30)*ramp(f, at(b, 'text')+6*i, 22) : 0,
  });
  ink(g, 'Text + Vision → Unified 1D RoPE · 统一 1D 旋转位置', 1410, 180, 22, Math.max(.35*rBase, uni), P.white);

  // YaRN frequency rescaling waves across Main and Index Branches.
  const stretch = on(b, 'extended', 96);
  const yarnA = on(b, 'yarn', 30)*rightFocus;
  ink(g, 'YaRN Frequency Scaling · 频率重缩放', 1445, 246, 24, yarnA, P.purple);
  const wX0 = 1130, wX1 = 1780;
  for (let br = 0; br < 2; br++) {
    const wy = 314+94*br;
    const brCue = br ? 'index' : 'main';
    const brA = Math.max(.34*rBase, on(b, brCue, 30)*rightFocus);
    const colBr = br ? P.purple : P.cyan;
    g.line([wX0, wy, wX1, wy], P.axis, 1, .4*brA, false, false, true);
    ink(g, br ? 'Index' : 'Main', wX0-18, wy, 23, brA, colBr, 'right');
    const wave:XY[] = Array.from({length:96}, (_, k) => {
      const u = k/95;
      return [mix(wX0, wX1, u), wy-24*Math.sin(2*Math.PI*u*mix(6, 2.6, stretch))];
    });
    g.path(wave, colBr, 3.2, brA, true, false, 10*yarnA);
  }

  // Omitted Attention Temperature Scaling (cleanly struck).
  const om = on(b, 'omit', 28)*rightFocus, tmp = on(b, 'temp', 30)*rightFocus;
  ink(g, 'Attention Temp Scaling · 温度缩放', 1410, 492, 24, om, P.gloss);
  strike(g, 1190, 1630, 492, tmp, tmp*.9, P.coral);
  cross(g, 1656, 492, 11, P.coral, tmp, on(b, 'temp', 36));

  // MSA2 constant 2,048 selected tokens vs growing context length N.
  const cX0 = 1110, cX1 = 1760, cY0 = 568, cY1 = 762;
  const msa = on(b, 'msa2', 32)*rightFocus, n20 = on(b, 'n2048', 32)*rightFocus;
  const grow = ramp(f, at(b, 'never2'), 110);
  g.line([cX0, cY1, cX1+10, cY1], P.white, 2, Math.max(.28*rBase, msa), true, true);
  g.line([cX0, cY1, cX0, cY0-8], P.white, 2, Math.max(.28*rBase, msa), true, true);
  ink(g, 'Context Length N → · 序列长度增长', (cX0+cX1)/2, cY1+32, 21, Math.max(.28*rBase, msa), P.gloss);
  // Dense linear growth reference (dim coral dashed) with label cleanly above-left of the line.
  g.line([cX0, cY1-14, cX1-20, cY0+8], P.coral, 1.8, .55*msa, false, false, true);
  ink(g, 'Dense O(N)', cX1-112, cY0-2, 20, .85*msa, P.coral, 'right');
  // Flat constant MSA2 line at 2,048 tokens!
  const flatY = 682;
  const flatPts:XY[] = [[cX0, flatY], [mix(cX0+80, cX1-16, Math.max(n20*.5, grow)), flatY]];
  g.path(flatPts, P.gold, 4.5, n20, true, false, 14*n20);
  const dotX = flatPts[1][0];
  g.dot(dotX, flatY, 10, P.gold, n20, true, 14*n20);
  g.dot(dotX, flatY, 3.5, P.white, n20);
  tex(g, `${col(P.gold, '2{,}048')}\\;\\text{Selected}`, 1320, 624, 34,
    {a:n20, write:on(b, 'n2048', 44), glow:10*n20});
  ink(g, '序列变长，选取数恒定', 1435, 728, 22, on(b, 'never2', 30)*rightFocus, P.gold);

  ink(g, 'MiniMax-M4 · §2 (p. 11)', 1780, 856, 18, base, P.gloss, 'right', 'source');
}

// ── 3.12 ────────────────────────────────────────────────────────────────────
// 3D silicon MMA/HBM die beneath the whiteboard architecture blueprint → warning → 3 integers → Act 4 Roofline.
const DIE_SPECS = [
  {n:'128', en:'Query Heads · 查询头', law:'Registers · 寄存器', numCue:'n128', lawCue:'register', color:P.gold, x:290, diePt:[-1.3, -1.2, 0] as Vec3},
  {n:'256', en:'Head Dim · 头维度', law:'Atomic Writes · 原子写', numCue:'n256', lawCue:'atomic', color:P.green, x:710, diePt:[0.0, -1.2, 0] as Vec3},
  {n:'16', en:'Token Block · 词元块', law:'4 KiB SSD Page · 固态页', numCue:'n16', lawCue:'kib', color:P.purple, x:1130, diePt:[1.3, -1.2, 0] as Vec3},
] as const;

export function silicon(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  const bp = Math.max(.5*base, on(b, 'blueprint', 32));
  const hw = on(b, 'silicon', 52);

  // Header.
  ink(g, 'Full M4 Blueprint → Silicon Reality · 模型架构落向真实硅片', 140, 70, 32, base, P.white, 'left');

  // ── 3D Silicon Die Plane (left-center stage) ──────────────────────────────
  const yaw = mix(-.54, -.34, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.54, dist:6.9, cx:680, cy:392, scale:1080, target:[0, 0, .15]});
  drawGrid3D(g, cam, {
    xRange:[-2.4, 2.4], yRange:[-1.6, 1.6], stepX:.8, stepY:.8,
    color:P.blue, borderColor:hw > .3 ? P.cyan : P.lightCyan,
    a:.32*bp, borderAlpha:.85*bp, main:true,
  });

  // 3D MMA Compute Tiles arranged in a 4×3 grid on the die surface (light up on `silicon`).
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x0 = -2.0+c*1.02, y0 = -.95+r*.84, dx = .82, dy = .64;
    const pts = ([[x0, y0], [x0+dx, y0], [x0+dx, y0+dy], [x0, y0+dy]] as const).map(([u, v]) => proj(cam, [u, v, .02]));
    const tileLit = hw*ramp(f, at(b, 'silicon')+5*(r+c), 24);
    const pulse = .65+.35*Math.sin(f/16+(r*4+c)*.7);
    g.poly(pts, {
      fill:P.cyan, fill2:P.blue, line:P.lightCyan, st:1.2,
      a:Math.max(.26*bp, tileLit), fillAlpha:mix(.08, .55*pulse, tileLit), glow:8*tileLit,
    });
  }

  // Hovering whiteboard architecture curves settling down onto the silicon die.
  const zArch = mix(.58, .05, hw);
  for (let k = 0; k < 3; k++) {
    const x = -1.45+k*1.45;
    const arch:Vec3[] = Array.from({length:21}, (_, i) => {
      const u = i/20;
      return [x, mix(-1.35, 1.35, u), zArch+.16*Math.sin(Math.PI*u)*(1-.7*hw)] as Vec3;
    });
    drawCurve3D(g, cam, arch, k === 1 ? P.gold : P.lightCyan, {st:2.5, a:.85*bp*mix(1, .45, hw), glow:6*(1-hw)});
  }
  // Architecture blueprint tags floating gently above the die before silicon takes over.
  const bpTag = bp*off(b, 'fewer', 45);
  if (bpTag > .005) {
    const specs:[string, Vec3][] = [['MSA2 · TopK', [-1.45, 1.4, zArch+.2]], ['MoE · FP4', [0, 1.4, zArch+.2]], ['ViT · 3D RoPE', [1.45, 1.4, zArch+.2]]];
    specs.forEach(([s, p]) => {
      const [px, py] = proj(cam, p);
      ink(g, s, px, Math.max(122, py-18), 22, bpTag, P.lightCyan);
    });
  }

  // HBM Memory Channels along the front edge of the 3D die + flowing emerald packets.
  const hbmPts:XY[] = Array.from({length:25}, (_, i) => proj(cam, [mix(-2.3, 2.3, i/24), -1.52, .03]));
  const hbmPts2:XY[] = Array.from({length:25}, (_, i) => proj(cam, [mix(-2.3, 2.3, i/24), -1.36, .03]));
  g.path(hbmPts, P.green, 3.5, hw, true, false, 12*hw);
  g.path(hbmPts2, P.green, 2, .65*hw);
  for (let k = 0; k < 3; k++) packet(g, hbmPts, cycle(f, 82, k/3), P.green, hw, 6);

  // Margin call-outs with thin leaders (kept clear of both the 3D die and the bottom zoom-ribbons).
  const mmaTag = hw;
  if (mmaTag > .005) {
    const [tx, ty] = proj(cam, [-1.95, 1.0, .04]);
    ink(g, 'MMA Tiles · 矩阵单元', 140, 184, 24, mmaTag, P.cyan, 'left');
    g.line([360, 190, tx, ty], P.cyan, 1.5, .8*mmaTag);
    g.dot(tx, ty, 4.5, P.cyan, mmaTag, false, 8);

    const [hx, hy] = proj(cam, [-2.15, -1.48, .03]);
    ink(g, 'HBM Channels · 显存通道', 140, 456, 24, mmaTag, P.green, 'left');
    g.line([390, 456, hx, hy], P.green, 1.5, .8*mmaTag);
    g.dot(hx, hy, 4.5, P.green, mmaTag, false, 8);
  }

  // ── Right-Top Contrast Bars: Paper FLOPs ↓ vs Silicon Time ↑ ─────────────
  const bx = 1280, bw = 460;
  const fl = on(b, 'flops', 32), ms = on(b, 'ms', 32);
  const fewer = on(b, 'fewer', 56), slow = on(b, 'slow', 56);

  // Paper FLOPs bar drops sharply.
  ink(g, 'Paper FLOPs · 纸面算力', bx, 152, 24, fl, P.white, 'left');
  g.rect([bx, 178, bw, 32], P.axis, 1.5, fl, true, true);
  const flW = mix(bw, bw*.3, fewer);
  g.gradRect([bx, 178, flW, 32], P.gold, P.green, {a:fl, line:P.white, st:1.2, glow:10*fewer});
  ink(g, '↓', bx+flW+18, 194, 26, fl*fewer, P.gold, 'left');

  // Silicon Time bar swells past the baseline in glowing coral!
  ink(g, 'Silicon Time · 硅片耗时 (ms)', bx, 266, 24, ms, P.white, 'left');
  const baseMsW = bw*.56;
  g.rect([bx, 292, baseMsW, 32], P.axis, 1.5, ms, true, true);
  const msW = mix(baseMsW, bw, slow);
  g.gradRect([bx, 292, msW, 32], P.orange, P.coral, {a:ms, line:P.white, st:1.2, glow:14*slow});

  // Warning beacon.
  const krn = on(b, 'kernel', 30);
  g.dot(bx+10, 390, 9, P.coral, krn, true, 14*krn);
  g.dot(bx+10, 390, 3.5, P.white, krn);
  ink(g, 'Fewer Tokens ≠ Faster Kernel', bx+34, 390, 27, krn, P.coral, 'left', 'anchor', 700);
  ink(g, '算得少不等于跑得快', bx+34, 434, 24, krn, P.gloss, 'left');

  // ── Bottom Row: The Three Clean Integers & Hardware Laws ──────────────────
  DIE_SPECS.forEach(({n, en, law, numCue, lawCue, color, x, diePt}) => {
    const na = on(b, numCue, 28), la = on(b, lawCue, 30);
    // Subtle glowing leader beam tying each integer to the silicon die above.
    const [dx, dy] = proj(cam, diePt);
    g.zoomRibbon([dx-24, dx+24, dy+4], [x-68, x+68, 668], color,
      {fill2:P.bg, line:color, st:1.2, a:.75*na, fillAlpha:.12, t:on(b, numCue, 44)});
    // Crisp top bar accent + big colour-linked LaTeX integer.
    g.gradRect([x-84, 668, 168, 6], color, P.white, {a:na, line:color, st:0, glow:10*na});
    tex(g, col(color, n), x, 720, 54, {a:na, write:on(b, numCue, 40), glow:10*na});
    ink(g, en, x, 774, 23, na, P.white);
    ink(g, law, x, 814, 22, la, color);
  });

  // ── Right-Bottom Portal → Act 4 Hardware Roofline ─────────────────────────
  const nx = on(b, 'act4', 32), drv = on(b, 'derive', 52), rf = on(b, 'roofline', 32);
  const rx0 = 1440, rx1 = 1780, ryB = 682, ryT = 538, rKnee = 1580;
  g.line([rx0, ryB, rx1, ryB], P.white, 2, nx, true, true);
  g.line([rx0, ryB, rx0, ryT-18], P.white, 2, nx, true, true);
  const roofCurve:XY[] = [[rx0+6, ryB-8], [rKnee, ryT], [rx1-14, ryT]];
  g.poly([[rx0+6, ryB], [rx0+6, ryB-8], [rKnee, ryT], [rx1-14, ryT], [rx1-14, ryB]],
    {fill:P.green, fill2:P.bg, a:nx*drv, fillAlpha:.18});
  g.path(trace(roofCurve, drv), P.green, 4, nx, true, false, 14*drv);
  if (drv > .45) {
    const uPt = clamp((drv-.45)/.55);
    const px = mix(rx0+60, rx1-60, uPt), py = px < rKnee ? mix(ryB-8, ryT, (px-rx0-6)/(rKnee-rx0-6)) : ryT;
    g.dot(px, py, 9, P.gold, nx, true, 12);
    g.dot(px, py, 3.5, P.white, nx);
  }
  ink(g, 'Act 4 · §3.1', 1610, 726, 26, nx, P.gold);
  ink(g, 'Hardware Roofline · 硬件推导', 1610, 772, 23, Math.max(.6*on(b, 's31', 28), rf), P.green);

  ink(g, 'MiniMax-M4 · §2 → §3.1 (p. 11)', 1780, 856, 18, base, P.gloss, 'right', 'source');
}
