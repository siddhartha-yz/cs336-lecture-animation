// Act 3.10–3.12 · Refined 3Blue1Brown Cinema:
// Unified 1M QAT precision flow, 5-layer gradient-decoupled DSpark + YaRN, and 128/256/16 morphing onto Hardware Roofline.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, col, cross, crossInk, cycle, dimTo, gradBox, gradIntervals,
  hBrace, hCtl, hPath, ink, lin, mix, mono, off, on, packet, ramp, strike, surround, tex, trace, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 3.10 · Unified QAT Precision Flow (1M Mid-Training → SFT → RL → Serving) ─
const STAGES = [
  {name:'1M Mid-Train', cue:'m1'},
  {name:'SFT', cue:'training'},
  {name:'RL Rollouts', cue:'rl'},
  {name:'Serving', cue:'serving'},
] as const;

export function precision(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  g.camera(mix(1, 1.012, ramp(f, at(b, 'moe'), 1400)), 0, 0, [960, 450]);

  // Top unified 4-stage luminous timeline floating directly on pure black (zero slide header).
  const tlX = 160, tlW = 1600, tlY = 104, tlH = 34, cellW = tlW/4;
  gradIntervals(g, [tlX, tlY, tlW, tlH], 4, base, {
    c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.green, base:.28, hi:.92,
    lit:i => {
      const c = i === 0 ? 'm1' : i === 1 ? 'training' : i === 2 ? 'rl' : 'serving';
      return Math.max(on(b, c, 32), on(b, 'm1', 50)*ramp(f, at(b, 'm1')+18*i, 36));
    },
    main:true,
  });
  STAGES.forEach(({name, cue}, i) => {
    const cx = tlX+(i+.5)*cellW;
    const lit = Math.max(on(b, cue, 28), on(b, 'm1', 40)*ramp(f, at(b, 'm1')+18*i, 36));
    crossInk(g, name, cx, 78, 22, base*dimTo(lit, .38), P.gloss, P.white, lit);
  });
  const sweep = on(b, 'm1', 72);
  g.path(trace([[tlX, tlY+tlH+5], [tlX+tlW, tlY+tlH+5]], sweep), P.gold, 2.2, base*sweep, true);
  surround(g, [tlX-4, tlY-4, tlW+8, tlH+8], P.gold, base*on(b, 'serving', 32), {st:1.5});

  // Spotlight dimming across the 3 precision lanes (1 active lane = 1.0, neighbors = 0.26; all light up on `selection`).
  const f1 = dimTo(on(b, 'moe', 30)*off(b, 'attn', 40)+on(b, 'selection', 40), .26)*on(b, 'moe', 32);
  const f2 = dimTo(on(b, 'attn', 30)*off(b, 'indexer', 40)+on(b, 'selection', 40), .26)*on(b, 'attn', 32);
  const f3 = on(b, 'indexer', 32);

  for (const y of [388, 604]) {
    g.line([160, y, 1760, y], P.axis, 1, .24*base, false, false, true);
  }

  // ── Lane 1: Routed MoE Experts · 1D Block-Scaled FP4 → BF16 Bwd GEMM ──────
  const l1 = Math.max(.2*base, f1);
  ink(g, 'Routed MoE Experts', 160, 250, 27, l1, P.white, 'left');
  ink(g, '路由专家线性层', 160, 290, 21, l1, P.gloss, 'left');
  tex(g, col(P.gold, '\\text{FP4}'), 160, 334, 26, {align:'left', a:on(b, 'fp4', 24)*l1, write:on(b, 'fp4', 36)});

  const b1d = on(b, 'block1d', 32), packed = on(b, 'pack', 52);
  const blockW = mix(344, 232, packed), blockX = 480;
  gradIntervals(g, [blockX, 254, blockW, 42], 8, l1*b1d, {
    c1:P.coral, c2:P.orange, hi1:P.gold, hi2:P.orange, base:.38, hi:.95,
    lit:i => on(b, 'fp4', 24)*ramp(f, at(b, 'fp4')+5*i, 24), main:true,
  });
  ink(g, '1D Block-Scaled FP4', blockX+blockW/2, 224, 21, l1*on(b, 'fp4', 24), P.gold);
  const fus = on(b, 'fusing', 30);
  hBrace(g, blockX, blockX+blockW, 304, 1, 14, P.gold, l1*fus);
  ink(g, 'Fused Scale + Pack', blockX+170, 344, 21, l1*fus, P.white);

  const had = on(b, 'had', 28);
  ink(g, 'Randomized Hadamard', 874, 224, 20, l1*had, P.gloss, 'left');
  strike(g, 872, 1084, 224, on(b, 'had', 36), l1*had*.88, P.coral);
  cross(g, 1106, 224, 9, P.coral, l1*had, on(b, 'had', 36));

  const fwd1 = hPath([blockX+blockW+12, 274], [1232, 260]);
  g.bezier(...hCtl([blockX+blockW+12, 274], [1232, 260]), P.gold, {st:2.4, a:.85*l1*on(b, 'pts', 30), t:on(b, 'pts', 42), arrow:true});
  for (let k = 0; k < 2; k++) packet(g, fwd1, cycle(f, 88, k/2), P.gold, l1*on(b, 'pack', 30), 5.5, k === 0 ? 6 : 0);

  const bwd1 = on(b, 'bf16', 32), deq1 = on(b, 'deq', 36);
  const bwd1Path = hPath([1232, 304], [blockX+blockW+12, 294]);
  g.bezier(...hCtl([1232, 304], [blockX+blockW+12, 294]), P.lightCyan, {st:2.2, a:.85*l1*bwd1, t:on(b, 'bwd', 42), arrow:true, dashed:true});
  packet(g, bwd1Path, cycle(f, 96, .2), P.lightCyan, l1*deq1, 5);

  tex(g, `${col(P.gold, '\\text{FP4}')} \\xrightarrow{\\text{dequant}} ${col(P.lightCyan, '\\text{BF16}')}\\;\\text{Bwd GEMM}`,
    1262, 278, 26, {align:'left', a:l1*bwd1, write:on(b, 'bf16', 44)});
  ink(g, '反量化操作数跑 BF16 反向矩阵乘', 1262, 336, 21, l1*deq1, P.gloss, 'left');

  // ── Lane 2: Attention & Shared Experts · FP8 + Unscaled FP8 E4M3 Replay P ─
  const l2 = Math.max(.18*base, f2);
  ink(g, 'Attention & Shared', 160, 466, 27, l2, P.white, 'left');
  ink(g, '注意力投影与共享专家', 160, 506, 21, l2, P.gloss, 'left');
  tex(g, col(P.cyan, '\\text{FP8}'), 160, 550, 26, {align:'left', a:on(b, 'fp8', 24)*l2, write:on(b, 'fp8', 36)});

  const fp8 = on(b, 'fp8', 30), sp = on(b, 'sparse', 30), e4 = on(b, 'e4m3', 32);
  gradIntervals(g, [480, 448, 310, 32], 6, l2*fp8, {
    c1:P.blue, c2:P.cyan, hi1:P.blue, hi2:P.lightCyan, base:.34, hi:.92,
    lit:i => on(b, 'shared', 24)*ramp(f, at(b, 'fp8')+6*i, 24), main:true,
  });
  ink(g, 'Proj & Shared (FP8)', 635, 424, 20, l2*fp8, P.lightCyan);

  gradIntervals(g, [480, 504, 360, 38], 6, l2*sp, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.30, hi:.94,
    lit:i => e4*ramp(f, at(b, 'e4m3')+7*i, 24), main:true,
  });
  ink(g, 'Unscaled FP8 E4M3 · 无块缩放稀疏注意', 660, 568, 21, l2*on(b, 'unscaled', 28), P.cyan);

  const rep = on(b, 'replays', 36), prb = on(b, 'prob', 32);
  const fwd2 = hPath([852, 512], [1232, 480]);
  g.bezier(...hCtl([852, 512], [1232, 480]), P.cyan, {st:2.4, a:.85*l2*e4, t:on(b, 'e4m3', 42), arrow:true});
  packet(g, fwd2, cycle(f, 84, .1), P.cyan, l2*e4, 5);

  const rplPath = hPath([1232, 526], [852, 536]);
  g.bezier(...hCtl([1232, 526], [852, 536]), P.lightCyan, {st:2.2, a:.88*l2*rep, t:on(b, 'fscale', 42), arrow:true, dashed:true});
  for (let k = 0; k < 2; k++) packet(g, rplPath, cycle(f, 92, k/2), P.lightCyan, l2*on(b, 'round', 28), 5);

  tex(g, `\\text{Replay Scale + Round} \\to ${col(P.cyan, 'P')}`, 1262, 496, 26, {
    align:'left', a:l2*rep, write:on(b, 'replays', 48),
  });
  ink(g, '反向重放缩放与舍入重构概率 P', 1262, 554, 21, l2*prb, P.gloss, 'left');

  // ── Lane 3: Indexer Q_I, K_I · Block-Scaled FP4 → BF16 Score → Top-K ─────
  const l3 = Math.max(.14*base, f3);
  ink(g, 'Indexer Q & K', 160, 682, 27, l3, P.white, 'left');
  ink(g, '索引器查询与键', 160, 722, 21, l3, P.gloss, 'left');
  tex(g, col(P.purple, 'Q_{I}, K_{I}'), 160, 766, 26, {align:'left', a:on(b, 'keys', 24)*l3, write:on(b, 'keys', 36)});

  const qk = on(b, 'keys', 28), fp4q = on(b, 'fp4q', 32), sc = on(b, 'score', 32), sel = on(b, 'selection', 32);
  gradIntervals(g, [480, 688, 176, 40], 4, l3*qk, {
    c1:P.purple, c2:P.magenta, hi1:P.purple, hi2:P.magenta, base:.40, hi:.92,
    lit:i => qk*ramp(f, at(b, 'keys')+5*i, 20), main:true,
  });
  ink(g, 'Index Q, K', 568, 660, 20, l3*qk, P.purple);

  const qLane = hPath([666, 708], [766, 708]);
  g.line([666, 708, mix(666, 766, fp4q), 708], P.gold, 2.4, l3*fp4q, fp4q > .95);
  packet(g, qLane, cycle(f, 64, 0), P.gold, l3*fp4q, 5);

  gradIntervals(g, [778, 688, 208, 40], 4, l3*fp4q, {
    c1:P.coral, c2:P.orange, hi1:P.gold, hi2:P.orange, base:.38, hi:.95,
    lit:i => fp4q*ramp(f, at(b, 'fp4q')+6*i, 20), main:true,
  });
  ink(g, 'Block-Scaled FP4', 882, 660, 20, l3*on(b, 'bs', 28), P.gold);

  const dLane = hPath([998, 708], [1162, 708]);
  g.bezier(...hCtl([998, 708], [1162, 708]), P.lightCyan, {st:2.4, a:.88*l3*sc, t:sc, arrow:true});
  packet(g, dLane, cycle(f, 70, .3), P.lightCyan, l3*sc, 5);
  tex(g, `${col(P.gold, '\\text{FP4}')} \\to ${col(P.lightCyan, '\\text{BF16}')}`, 1080, 664, 24, {a:l3*sc, write:on(b, 'score', 40)});

  gradBox(g, [1174, 686, 176, 44], P.blue, P.lightCyan, l3*sc, {dir:'y', line:P.white, st:1.25, main:true});
  ink(g, 'BF16 Score', 1262, 708, 22, l3*sc, P.bg, 'center', 'anchor', 700);

  const sLane = hPath([1360, 708], [1424, 708]);
  g.line([1360, 708, mix(1360, 1424, sel), 708], P.green, 2.4, l3*sel, sel > .95);
  packet(g, sLane, cycle(f, 60, .5), P.green, l3*sel, 5);

  const topIdx = new Set([1, 4, 6]);
  gradIntervals(g, [1436, 688, 324, 40], 8, l3*sel, {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.24, hi:.96,
    lit:i => topIdx.has(i) ? sel*ramp(f, at(b, 'selection')+8*i, 24) : 0, main:true,
  });
  ink(g, 'Adapts to Quant Error · 选块适应量化误差', 1598, 760, 21, l3*on(b, 'qerr', 30), P.green);

  ink(g, '§2.4.2', 1840, 856, 18, base*.4, P.gloss, 'right', 'source');
}

// ── 3.11 · 5-Layer Dense DSpark (Gradient-Decoupled) + Unified 1D RoPE YaRN ─
// Clean p2_05.png side-by-side layout directly on pure black (zero cards, zero slide titles).
export function dspark(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  const rightOn = on(b, 'text', 45);
  const leftFocus = dimTo(1-rightOn, .45);
  const rightFocus = dimTo(rightOn, .44);

  // Subtle vertical axis hairline dividing the two independent mechanisms.
  g.line([960, 108, 960, 816], P.axis, 1.2, .35*base, false, false, true);

  // ── LEFT: Draft Evolution (1-Step MTP → 5-Layer Dense DSpark + Stop-Grad) ─
  const preOn = on(b, 'pre', 28), m1On = on(b, 'm1', 32);
  gradIntervals(g, [164, 92, 684, 34], 2, base*leftFocus, {
    c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.green, base:.28, hi:.92,
    lit:i => i === 0 ? preOn*(1-m1On*.7) : m1On, main:true,
  });
  const preAct = preOn*(1-m1On);
  crossInk(g, 'Pre-Training', 335, 150, 21, base*mix(.42, 1, preAct*leftFocus), P.gloss, P.lightCyan, preAct);
  crossInk(g, '1M → Post-Training', 677, 150, 21, base*mix(.42, 1, m1On*leftFocus), P.gloss, P.green, m1On);

  // Luminous M4 Backbone column + thin emerald SurroundingRectangle when protected by Stop-Grad.
  const bbX = 156, bbY = 248, bbW = 192, bbH = 384;
  const unp = on(b, 'unpert', 36);
  gradBox(g, [bbX, bbY, bbW, bbH], P.blue, P.cyan, base*leftFocus, {dir:'y', line:P.lightCyan, st:1.5, fillAlpha:.38, main:true});
  for (let i = 1; i < 8; i++) g.line([bbX+10, bbY+i*bbH/8, bbX+bbW-10, bbY+i*bbH/8], P.white, 1, .2*base*leftFocus);
  surround(g, [bbX-6, bbY-6, bbW+12, bbH+12], P.green, unp*leftFocus, {st:2, main:true});
  ink(g, 'M4 Backbone', bbX+bbW/2, bbY-26, 24, base*leftFocus, P.white);
  ink(g, '主干模型', bbX+bbW/2, bbY+bbH+28, 21, base*leftFocus, P.gloss);

  // Forward hidden-state arrow (Backbone → Draft).
  const fwdLane = hPath([bbX+bbW+10, 358], [596, 358]);
  const mtpA = on(b, 'mtp', 30);
  g.bezier(...hCtl([bbX+bbW+10, 358], [596, 358]), P.cyan, {
    st:2.5, a:.88*leftFocus*Math.max(.25*base, mtpA), t:Math.max(.25*base, mtpA), arrow:true,
  });
  ink(g, 'Hidden State', 472, 328, 20, leftFocus*mtpA, P.lightCyan);
  for (let k = 0; k < 2; k++) packet(g, fwdLane, cycle(f, 80, k/2), P.cyan, leftFocus*mtpA, 5);

  // Phase 1: Single 1-Step MTP (fades cleanly into 5-Layer Dense DSpark).
  const early = off(b, 'replaces', 36), mtpShow = mtpA*early*leftFocus;
  if (mtpShow > .005) {
    gradBox(g, [608, 384, 256, 92], P.blue, P.lightCyan, mtpShow, {dir:'y', line:P.white, st:1.4, main:true});
    ink(g, '1-Step MTP', 736, 430, 27, mtpShow, P.bg, 'center', 'anchor', 700);
    ink(g, '单步多词元预测', 736, 506, 21, mtpShow, P.lightCyan);
    const jnt = on(b, 'jointly', 32)*early*leftFocus;
    const jLane = hPath([596, 506], [bbX+bbW+10, 506]);
    g.bezier(...hCtl([596, 506], [bbX+bbW+10, 506]), P.lightCyan, {st:2.4, a:.88*jnt, t:on(b, 'jointly', 40), arrow:true});
    for (let k = 0; k < 2; k++) packet(g, jLane, cycle(f, 84, k/2), P.lightCyan, jnt, 5);
    ink(g, '联合训练加速收敛', 510, 772, 23, on(b, 'conv', 30)*early*leftFocus, P.lightCyan);
  }

  // Phase 2: 5-Layer Dense DSpark luminous cyan→green stack.
  const ds = on(b, 'five', 34)*leftFocus;
  if (ds > .005) {
    ink(g, '5-Layer Dense DSpark', 736, 224, 24, on(b, 'dspark', 28)*leftFocus, P.green);
    for (let i = 0; i < 5; i++) {
      const a = ramp(f, at(b, 'five')+10*i, 28)*leftFocus;
      const y = 270+i*66;
      gradBox(g, [608, y, 256, 46], P.cyan, P.green, a, {dir:'y', line:P.white, st:1.3, main:true});
      mono(g, `DSpark L${i+1}`, 736, y+23, 21, a, P.bg);
    }
    ink(g, '5 层稠密草稿模型', 736, 616, 21, on(b, 'dspark', 28)*leftFocus, P.gloss);
  }

  // Mechanical coral Stop-Grad gate: gradients terminate cleanly at the double bar (∇_backbone = 0).
  const gr = on(b, 'grads', 30)*leftFocus, valve = on(b, 'never', 30)*leftFocus;
  if (gr > .005) {
    const vX = 472, vY = 506;
    const rSeg = hPath([596, vY], [vX+14, vY]);
    g.line([596, vY, mix(596, vX+14, gr), vY], P.coral, 2.8, gr, false, true);
    g.line([vX-16, vY, bbX+bbW+10, vY], P.axis, 1.6, .45*valve, false, false, true);
    for (let k = 0; k < 2; k++) packet(g, rSeg, cycle(f, 76, k/2), P.coral, on(b, 'backprop', 28)*leftFocus, 5);
    g.line([vX+4, vY-38, vX+4, vY+38], P.coral, 3.6, valve, false, true);
    g.line([vX-6, vY-30, vX-6, vY+30], P.coral, 2, .75*valve);
    cross(g, vX-28, vY, 10, P.coral, valve, on(b, 'backprop', 32));
    tex(g, col(P.coral, '\\nabla_{\\text{backbone}} = 0'), 472, 578, 28, {
      a:valve, write:on(b, 'never', 44),
    });
    ink(g, 'Stop-Grad · 梯度隔离', 472, 626, 21, valve, P.coral);
    ink(g, '梯度解耦，主干表征零扰动', 510, 772, 23, unp*leftFocus, P.green);
  }

  // ── RIGHT: Unified 1D RoPE + YaRN (No Temp Scaling) + Constant 2,048 ─────
  const rBase = Math.max(.36*base, on(b, 'positional', 32))*rightFocus;
  const uni = on(b, 'unified', 32)*rightFocus;
  const tokKinds = [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0];
  gradIntervals(g, [1040, 92, 740, 34], 12, Math.max(.42*rBase, on(b, 'text', 30)*rightFocus), {
    c1:P.blue, c2:P.purple, hi1:P.gold, hi2:P.orange, base:.34, hi:.95,
    lit:i => tokKinds[i] ? on(b, 'text', 30)*ramp(f, at(b, 'text')+6*i, 22) : 0, main:true,
  });
  ink(g, 'Unified 1D RoPE (Text + Vision)', 1410, 150, 21, Math.max(.35*rBase, uni), P.white);

  // Razor-sharp matte YaRN stretching sine waves across Main & Index Branches.
  const stretch = on(b, 'extended', 96);
  const yarnA = on(b, 'yarn', 30)*rightFocus;
  ink(g, 'YaRN Frequency Scaling · 频率重缩放', 1445, 220, 23, yarnA, P.purple);
  const wX0 = 1130, wX1 = 1780;
  for (let br = 0; br < 2; br++) {
    const wy = 292+90*br;
    const brA = Math.max(.32*rBase, on(b, br ? 'index' : 'main', 30)*rightFocus);
    const colBr = br ? P.purple : P.cyan;
    g.line([wX0, wy, wX1, wy], P.axis, 1, .35*brA, false, false, true);
    ink(g, br ? 'Index' : 'Main', wX0-18, wy, 22, brA, colBr, 'right');
    const wave:XY[] = Array.from({length:96}, (_, k) => {
      const u = k/95;
      return [mix(wX0, wX1, u), wy-24*Math.sin(2*Math.PI*u*mix(6, 2.6, stretch))];
    });
    g.path(wave, colBr, 2.8, brA, true);
  }

  // Struck-out Attention Temperature Scaling.
  const om = on(b, 'omit', 28)*rightFocus, tmp = on(b, 'temp', 30)*rightFocus;
  ink(g, 'Attention Temp Scaling', 1410, 466, 23, om, P.gloss);
  strike(g, 1280, 1540, 466, tmp, tmp*.88, P.coral);
  cross(g, 1566, 466, 10, P.coral, tmp, on(b, 'temp', 36));

  // Clean coordinate plot: constant 2,048 Selected (gold) vs linear Dense O(N) (coral dashed).
  const cX0 = 1110, cX1 = 1760, cY0 = 556, cY1 = 762;
  const msa = on(b, 'msa2', 32)*rightFocus, n20 = on(b, 'n2048', 32)*rightFocus;
  const grow = ramp(f, at(b, 'never2'), 110);
  g.line([cX0, cY1, cX1+10, cY1], P.white, 1.6, Math.max(.26*rBase, msa), true, true);
  g.line([cX0, cY1, cX0, cY0-8], P.white, 1.6, Math.max(.26*rBase, msa), true, true);
  ink(g, 'Context Length N →', (cX0+cX1)/2, cY1+32, 21, Math.max(.26*rBase, msa), P.gloss);
  g.line([cX0, cY1-14, cX1-20, cY0+8], P.coral, 1.6, .58*msa, false, false, true);
  ink(g, 'Dense O(N)', cX1-106, cY0, 20, .85*msa, P.coral, 'right');

  const flatY = 678;
  const flatEnd = mix(cX0+80, cX1-16, Math.max(n20*.5, grow));
  g.path([[cX0, flatY], [flatEnd, flatY]], P.gold, 3.6, n20, true);
  g.dot(flatEnd, flatY, 7.5, P.gold, n20, true, 6);
  g.dot(flatEnd, flatY, 2.8, P.white, n20);
  tex(g, `${col(P.gold, '2{,}048')}\\;\\text{Selected}`, 1320, 618, 34, {a:n20, write:on(b, 'n2048', 44)});
  ink(g, '序列变长，选取数恒定', 1435, 724, 21, on(b, 'never2', 30)*rightFocus, P.gold);

  ink(g, '§2', 1840, 856, 18, base*.4, P.gloss, 'right', 'source');
}

// ── 3.12 · Architecture Blueprint → 128, 256, 16 Morphing Onto Hardware Roofline ─
// ZERO "Act 4" text anywhere! Zero glow! The 3 clean integers physically glide onto the rising roofline slope,
// each integer staying cleanly ABOVE its subtitle (>= 42px center-to-center) at EVERY frame with zero collision!
const DIE_SPECS = [
  {
    n:'128', en:'Query Heads', law:'Registers', numCue:'n128', lawCue:'register',
    color:P.gold, x0:320, y0:606, roofU:.25, diePt:[-1.3, -1.2, 0] as Vec3,
  },
  {
    n:'256', en:'Head Dim', law:'Atomic Writes', numCue:'n256', lawCue:'atomic',
    color:P.green, x0:660, y0:606, roofU:.56, diePt:[0.0, -1.2, 0] as Vec3,
  },
  {
    n:'16', en:'Token Block', law:'4 KiB SSD Page', numCue:'n16', lawCue:'kib',
    color:P.purple, x0:1000, y0:606, roofU:.87, diePt:[1.3, -1.2, 0] as Vec3,
  },
] as const;

export function silicon(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  const bp = Math.max(.48*base, on(b, 'blueprint', 32));
  const hw = on(b, 'silicon', 52);
  const preLetOut = off(b, 'let', 24); // Strict fade-out BEFORE roofline morph starts!
  const morph = ramp(f, at(b, 'let'), 78);
  const upperDim = mix(1, .20, morph);

  // ── Upper-Left: Enriched 3D Silicon Wafer Die (Substrate Bevel + Gradient MMA Tiles + HBM Bus) ──
  const yaw = mix(-.54, -.34, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.54, dist:7.0, cx:604, cy:296, scale:960, target:[0, 0, .15]});
  // Physical 3D wafer thickness facets (front + right bevel) for tangible silicon depth.
  const zSub = -.14;
  const frontBevel:XY[] = [
    proj(cam, [-2.3, -1.5, 0]), proj(cam, [2.3, -1.5, 0]),
    proj(cam, [2.3, -1.5, zSub]), proj(cam, [-2.3, -1.5, zSub]),
  ];
  const rightBevel:XY[] = [
    proj(cam, [2.3, -1.5, 0]), proj(cam, [2.3, 1.5, 0]),
    proj(cam, [2.3, 1.5, zSub]), proj(cam, [2.3, -1.5, zSub]),
  ];
  g.poly(frontBevel, {fill:P.blue, fill2:P.cyan, line:P.lightCyan, st:1, a:bp*upperDim, fillAlpha:.22, main:false});
  g.poly(rightBevel, {fill:P.blue, fill2:P.purple, line:P.lightCyan, st:1, a:bp*upperDim, fillAlpha:.18, main:false});

  drawGrid3D(g, cam, {
    xRange:[-2.3, 2.3], yRange:[-1.5, 1.5], stepX:.76, stepY:.75,
    color:P.blue, borderColor:P.lightCyan, a:.28*bp*upperDim, borderAlpha:.78*bp*upperDim, main:true,
  });

  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x0 = -1.92+c*.98, y0 = -.90+r*.78, dx = .78, dy = .60;
    const pts = ([[x0, y0], [x0+dx, y0], [x0+dx, y0+dy], [x0, y0+dy]] as const).map(([u, v]) => proj(cam, [u, v, .02]));
    const tileLit = hw*ramp(f, at(b, 'silicon')+5*(r+c), 24);
    const pulse = .84+.16*Math.sin(f*.06+r+c);
    g.poly(pts, {
      fill:P.blue, fill2:P.lightCyan, line:P.lightCyan, st:1.15,
      a:Math.max(.26*bp, tileLit)*upperDim, fillAlpha:mix(.12, .52*pulse, tileLit), main:true,
    });
  }

  // Hovering whiteboard blueprint curves settling cleanly onto the silicon grid.
  const zArch = mix(.56, .04, hw);
  for (let k = 0; k < 3; k++) {
    const x = -1.35+k*1.35;
    const arch:Vec3[] = Array.from({length:21}, (_, i) => {
      const u = i/20;
      return [x, mix(-1.25, 1.25, u), zArch+.15*Math.sin(Math.PI*u)*(1-.7*hw)] as Vec3;
    });
    drawCurve3D(g, cam, arch, k === 1 ? P.gold : P.lightCyan, {st:2.2, a:.82*bp*mix(1, .42, hw)*upperDim});
  }
  const bpTag = bp*off(b, 'fewer', 45)*upperDim;
  if (bpTag > .005) {
    const specs:[string, Vec3][] = [['MSA2', [-1.35, 1.32, zArch+.18]], ['MoE / FP4', [0, 1.32, zArch+.18]], ['ViT / 3D RoPE', [1.35, 1.32, zArch+.18]]];
    specs.forEach(([s, p]) => {
      const [px, py] = proj(cam, p);
      ink(g, s, px, Math.max(82, py-14), 21, bpTag, P.lightCyan);
    });
  }

  // Emerald HBM bus along the front edge of the die.
  const hbmPts:XY[] = Array.from({length:25}, (_, i) => proj(cam, [mix(-2.2, 2.2, i/24), -1.44, .03]));
  g.path(hbmPts, P.green, 3, hw*upperDim, true);
  for (let k = 0; k < 3; k++) packet(g, hbmPts, cycle(f, 82, k/3), P.green, hw*upperDim, 5);

  if (hw*preLetOut > .01) {
    const [tx, ty] = proj(cam, [-1.85, .95, .04]);
    ink(g, 'MMA Tiles', 148, 124, 22, hw*preLetOut, P.cyan, 'left');
    g.line([268, 128, tx, ty], P.cyan, 1.3, .75*hw*preLetOut);
    const [hx, hy] = proj(cam, [-2.05, -1.40, .03]);
    ink(g, 'HBM Bus', 148, 378, 22, hw*preLetOut, P.green, 'left');
    g.line([254, 378, hx, hy], P.green, 1.3, .75*hw*preLetOut);
  }

  // ── Upper-Right: Stark Luminous Gradient Contrast (Paper FLOPs ↓ vs Silicon Time ↑) ──
  const bx = 1196, bw = 540;
  const fl = on(b, 'flops', 32)*preLetOut, ms = on(b, 'ms', 32)*preLetOut;
  const fewer = on(b, 'fewer', 56), slow = on(b, 'slow', 56);

  ink(g, 'Paper FLOPs', bx, 114, 23, fl, P.white, 'left');
  g.rect([bx, 140, bw, 32], P.axis, 1.3, fl, true, true);
  const flW = mix(bw, bw*.3, fewer);
  gradBox(g, [bx, 140, flW, 32], P.gold, P.green, fl, {dir:'x', line:P.white, st:1.25, main:true});
  ink(g, '↓', bx+flW+18, 156, 26, fl*fewer, P.gold, 'left');

  ink(g, 'Silicon Time (ms)', bx, 224, 23, ms, P.white, 'left');
  const baseMsW = bw*.54;
  g.rect([bx, 250, baseMsW, 32], P.axis, 1.3, ms, true, true);
  const msW = mix(baseMsW, bw, slow);
  gradBox(g, [bx, 250, msW, 32], P.orange, P.coral, ms, {dir:'x', line:P.white, st:1.25, main:true});

  const krn = on(b, 'kernel', 30)*preLetOut;
  ink(g, 'Fewer Tokens ≠ Faster Kernel', bx, 336, 27, krn, P.coral, 'left', 'anchor', 700);
  ink(g, '算得少不等于跑得快', bx, 376, 22, krn, P.gloss, 'left');

  // ── Wide Hardware Roofline Stage (spans x = 180..1760 so 128, 256, 16 NEVER cross the Y-axis!) ──
  const rfOn = on(b, 'let', 32), drv = on(b, 'derive', 64), rfTxt = on(b, 'roofline', 28);
  const rx0 = 180, rx1 = 1760, ryB = 794, ryT = 472, rKnee = 1420;

  if (rfOn > .005) {
    g.line([rx0, ryB, rx1+12, ryB], P.white, 1.8, rfOn, true, true);
    g.line([rx0, ryB, rx0, ryT-24], P.white, 1.8, rfOn, true, true);
    ink(g, 'Arithmetic Intensity', (rx0+rx1)/2, ryB+36, 21, rfOn, P.gloss);
    ink(g, 'Perf', rx0-18, ryT-10, 20, rfOn, P.gloss, 'right');

    const roofCurve:XY[] = [[rx0+24, ryB-16], [rKnee, ryT], [rx1-12, ryT]];
    g.poly([[rx0+24, ryB], [rx0+24, ryB-16], [rKnee, ryT], [rx1-12, ryT], [rx1-12, ryB]], {
      fill:P.cyan, fill2:P.green, a:rfOn*drv, fillAlpha:.14, main:false,
    });
    g.path(trace(roofCurve, drv), P.green, 3.6, rfOn, true);
    g.line([rKnee, ryT, rKnee, ryB], P.axis, 1.2, .45*rfOn*drv, false, false, true);
    ink(g, 'Hardware Roofline · 硬件 Roofline', (rKnee+rx1)/2, ryT-32, 23, Math.max(.55*on(b, 's31', 28), rfTxt), P.green);
  }

  // ── The 3 Clean Integers (128, 256, 16) Physically Morphing Onto the Rising Roofline Slope! ──
  DIE_SPECS.forEach(({n, en, law, numCue, lawCue, color, x0, y0, roofU, diePt}) => {
    const na = on(b, numCue, 28), la = on(b, lawCue, 30);
    // Operating point along the rising memory-bound slope (strictly right of rx0 = 180).
    const rtx = mix(rx0+24, rKnee, roofU);
    const rty = mix(ryB-16, ryT, roofU);

    // Subtle leader from 3D die retires completely BEFORE morph begins (zero line-thru!).
    const [dx, dy] = proj(cam, diePt);
    if (na*preLetOut > .01) {
      g.line([dx, dy+6, x0, y0-44], color, 1.4, .55*na*preLetOut, false, false, true);
    }

    // Smooth physical glide: integer ALWAYS stays >= 42px cleanly ABOVE its subtitle at every frame!
    const cx = mix(x0, rtx, morph);
    const numY = mix(y0, rty-92, morph);
    const lawY = mix(y0+84, rty-50, morph);

    // Dashed drop-line & operating dot emerge cleanly once the integer settles above the slope (1 hero focal glow on 256).
    if (morph > .72) {
      const land = clamp((morph-.72)/.28);
      g.line([rtx, rty, rtx, ryB], color, 1.3, .55*land, false, false, true);
      g.dot(rtx, rty, 7.5, color, land, true, n === '256' ? 6 : 0);
      g.dot(rtx, rty, 2.8, P.white, land);
    }

    // Hero color-linked LaTeX integer + hardware law label (`en` retires cleanly before morph starts).
    tex(g, col(color, n), cx, numY, 48, {a:na, write:on(b, numCue, 40)});
    ink(g, en, x0, y0+46, 22, na*preLetOut, P.white);
    ink(g, law, cx, lawY, 21, la, color);
  });

  // Clean horizontal brace tying the 3 integers before they rise onto the roofline.
  hBrace(g, 220, 1100, 738, 1, 14, P.axis, on(b, 'laws', 28)*preLetOut);
  ink(g, '§3.1 Hardware Roofline', 1840, 856, 18, base*.4, P.gloss, 'right', 'source');
}
