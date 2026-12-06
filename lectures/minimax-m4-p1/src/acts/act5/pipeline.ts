// Act 5.1–5.3: Fig 7a Decoupled ViT & Combined-1F1B, Selective Recompute vs Offload, Fig 7b UltraEP + DMA.
import {
  Clock, Stage, P, at, between, bezPts, check, clamp, col, cycle, dimTo, ease, hPath, ink, intervals,
  mix, off, on, packet, rail, ramp, sPath, stream, tex, texW, trace, type XY,
} from './kit';

// ── 5.1 · Fig 7a Decoupled ViT + Interleaved Combined-1F1B ─────────────────
export function schedule(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.018, ramp(f, at(b, 'pipeline'), 1100)), 0, 0, [960, 450]);

  // A · Act 5 chapter card (matches Act 4.1 typography + expanding gold rule).
  const card = clamp(f/16)*off(b, 'fig', 34);
  if (card > 0) {
    const L = 440*ramp(f, 0, 52);
    g.line([960-L, 468, 960+L, 468], P.gold, 2.5, card, false, true, false, 10);
    ink(g, 'ACT 5', 960, 326, 104, card*ramp(f, 4, 30), P.white, 'center', 'anchor');
    ink(g, '§3.2 · pp. 14–20', 960, 408, 28, card*on(b, 'chapter', 28), P.gold, 'center', 'source');
    ink(g, '大规模训练底座 · 千卡多模态流水编排', 960, 532, 42, card*on(b, 'chapter', 32), P.white);
    ink(g, 'Large-Scale Training Infrastructure', 960, 598, 28, card*on(b, 'chapter', 40), P.gloss);
  }

  // B · Fig 7a Cluster-Scale Scheduler.
  const a = on(b, 'fig', 32);
  if (a <= .002) return;

  ink(g, 'Fig 7a · Decoupled ViT & Interleaved Combined-1F1B', 190, 96, 32, a, P.white, 'left');
  ink(g, '视觉编码与语言主干解耦调度', 1730, 96, 26, a, P.gloss, 'right');

  const vitOn = on(b, 'decouple', 28);
  const vitFill = between(b, 'vision', 'batch');
  const pipe = on(b, 'pipeline', 28);
  const recomp = on(b, 'recompute', 28);
  const bwd = on(b, 'backward', 28);
  const ovl = on(b, 'overlap', 28);
  const gather = on(b, 'gather', 28);
  const reduce = on(b, 'reduce', 28);
  const comb = on(b, 'combined', 28);

  // Focus dimming: dim earlier zones softly while highlighting the active phrase, then all bright at end.
  const allFull = on(b, 'pp', 36);
  const fVit = dimTo(Math.max(1-pipe, allFull), .52);
  const fPipe = dimTo(Math.max(pipe*(1-recomp), comb, allFull), .48);
  const fTail = dimTo(Math.max(recomp, bwd, ovl, allFull), .55);

  // Phase headers & clean overhead brackets (y = 148..178).
  const phases:readonly [number, number, string, string, number][] = [
    [250, 444, 'ViT Fwd', P.green, vitOn*fVit],
    [474, 1318, 'LLM Combined-1F1B', P.white, Math.max(pipe*.7, comb)*fPipe],
    [1346, 1582, 'ViT Recomp + Bwd', P.green, Math.max(recomp, bwd)*fTail],
    [1610, 1736, 'Opt Step', P.gold, bwd*fTail],
  ];
  for (const [x0, x1, label, color, al] of phases) {
    g.path([[x0, 184], [x0, 170], [x1, 170], [x1, 184]], color, 1.8, al*.85);
    ink(g, label, (x0+x1)/2, 146, 24, al, color);
  }

  // 4 Physical Ranks (PP=4, VPP=2, 8 micro-batches).
  const R0Y = 224, RSTEP = 114, RH = 52;
  const rep = on(b, 'replicate', 28);
  for (let r = 0; r < 4; r++) {
    const y = R0Y+RSTEP*r;
    ink(g, 'Rank '+String(r), 226, y+RH/2, 24, a, P.gloss, 'right');
    g.line([248, y+RH/2, 1738, y+RH/2], P.axis, 1.2, .42*a, false, true);

    // 1) Replicated ViT forward across all ranks before LLM starts.
    g.rect([250, y, 194, RH], P.green, 1.8, rep*fVit, true);
    if (vitFill > .005) {
      g.gradRect([252, y+2, 190*vitFill, RH-4], P.cyan, P.green,
        {a:rep*fVit, line:P.white, st:1, glow:8*vitFill*fVit});
    }
    ink(g, 'ViT', 347, y+RH/2, 22, vitFill*fVit, P.bg, 'center', 'anchor', 700);

    // 2) LLM Interleaved Combined-1F1B (warm-up -> merged F&B steady -> cooldown).
    const warm = 2*(3-r)+4, pairs = 16-warm, pitch = 30.2, sx = 476+r*pitch;
    for (let i = 0; i < warm+pairs+warm; i++) {
      const x = sx+i*pitch, isFwd = i < 16, isBwd = i >= warm, paired = isFwd && isBwd;
      const enter = pipe*ease((f-at(b, 'pipeline')-1.8*i-3*r)/22)*fPipe;
      if (enter <= .005) continue;
      if (isFwd) {
        g.gradRect([x, y, pitch-3, paired ? RH/2-1 : RH], P.coral, P.orange,
          {a:enter*.94, line:P.white, st:.8, glow:paired ? 4*comb : 0});
      }
      if (isBwd) {
        g.gradRect([x, y+(paired ? RH/2+1 : 0), pitch-3, paired ? RH/2-1 : RH], P.blue, P.cyan,
          {a:enter*.94, line:P.white, st:.8, glow:paired ? 4*comb : 0});
      }
      if (paired && comb > .05) {
        g.line([x, y+RH/2, x+pitch-3, y+RH/2], P.gold, 1.5, enter*comb);
      }
    }

    // 3) ViT activation recompute + backward on all ranks.
    g.gradRect([1346, y, 76, RH], P.lightCyan, P.cyan, {a:recomp*fTail, line:P.white, st:1});
    g.gradRect([1428, y, 154, RH], P.cyan, P.green, {a:bwd*fTail, line:P.white, st:1, glow:8*ovl});
    ink(g, 'Bwd', 1505, y+RH/2, 20, bwd*fTail, P.bg, 'center', 'anchor', 700);

    // 4) Overlapped LLM DP Collectives directly underneath ViT Recompute + Bwd.
    const cy = y+RH+10, ch = 16;
    g.rect([1346, cy, 236, ch], P.axis, 1, ovl*fTail*.7);
    if (gather > .01) {
      g.gradRect([1346, cy, 114, ch], P.gold, P.orange, {a:gather*fTail, line:P.white, st:.8, glow:6*gather});
    }
    if (reduce > .01) {
      g.gradRect([1466, cy, 116, ch], P.purple, P.magenta, {a:reduce*fTail, line:P.white, st:.8, glow:6*reduce});
    }
    // Subtle vertical overlap ribbon connecting ViT Bwd to DP Collectives on Rank 3.
    if (r === 3 && ovl > .01) {
      g.zoomRibbon([1346, 1582, y+RH], [1346, 1582, cy], P.gold,
        {fill2:P.purple, line:P.gold, st:1, a:ovl*.8, fillAlpha:.22});
    }

    // 5) Optimizer step.
    g.gradRect([1610, y, 126, RH], P.gold, P.bg, {a:bwd*fTail*.85, line:P.gold, st:1.6});
    ink(g, 'Opt', 1673, y+RH/2, 22, bwd*fTail, P.gold);
  }

  // Time rail & legend.
  rail(g, 248, 1742, 686, a);
  ink(g, 'Time · 训练步时间轴', 1738, 666, 20, a, P.gloss, 'right');

  // Compact colour legend at y = 744.
  const leg:readonly [number, string, string, number][] = [
    [260, P.coral, 'Fwd 前向', pipe],
    [455, P.blue, 'Bwd 反向', pipe],
    [650, P.gold, 'F&B 合并', comb],
    [850, P.lightCyan, 'Recompute 重算', recomp],
    [1120, P.gold, 'All-Gather 参数全收集', gather],
    [1440, P.purple, 'Grad-Reduce 梯度归约', reduce],
  ];
  for (const [lx, lc, ls, la] of leg) {
    g.data([lx, 736, 16, 16], lc, la);
    ink(g, ls, lx+26, 744, 22, la, P.gloss, 'left');
  }

  // Parallelism specification in crisp colour-linked LaTeX at y = 808.
  const specPieces:readonly [string, string][] = [
    [col(P.cyan, '\\text{PP} = 4'), 'pp'],
    ['\\;\\cdot\\;'+col(P.lightCyan, '\\text{VPP} = 2'), 'vpp'],
    ['\\;\\cdot\\;'+col(P.white, '8\\;\\text{Micro-Batches}'), 'micro'],
    ['\\;\\cdot\\;'+col(P.gold, '\\text{EP}'), 'ep'],
    ['\\;\\cdot\\;'+col(P.purple, '\\text{CP}'), 'cp'],
  ];
  const sizes = specPieces.map(([s]) => texW(s, 32));
  const totalW = sizes.reduce((acc, w) => acc+w, 0)+24*(specPieces.length-1);
  let cx = 960-totalW/2;
  specPieces.forEach(([s, cue], i) => {
    tex(g, s, cx, 810, 32, {align:'left', a:on(b, cue, 16), write:on(b, cue, 34)});
    cx += sizes[i]+24;
  });
}

// ── 5.2 · Selective Recomputation vs Activation Offloading ──────────────────
export function memory(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const offA = on(b, 'offload', 28);
  const recA = on(b, 'recompute', 28);
  const choose = on(b, 'choose', 28);
  const pcie = on(b, 'pcie', 28);
  const fight = on(b, 'fight', 28);
  const rdma = on(b, 'rdma', 28);
  const comb = on(b, 'combine', 28);
  const rel = on(b, 'release', 28);
  const peak = on(b, 'peak', 48);
  const bound = on(b, 'bound', 64);
  const cool = on(b, 'cool', 28);

  // Subtle focus shift: left hot during PCIe/RDMA fight, right hot during immediate free + cooldown.
  const lf = dimTo(1-.55*rel, .42);
  const rf = dimTo(Math.max(choose, rel), .52);

  // Center spine.
  g.line([960, 124, 960, 824], P.axis, 1.5, skel*.65, false, true);

  // Column titles.
  ink(g, 'Activation Offloading · 激活卸载', 520, 96, 30, Math.max(skel*.45, offA)*lf,
    fight > .2 ? P.coral : P.white);
  ink(g, 'Selective Recomputation · 选择性重算', 1400, 96, 30, Math.max(skel*.45, recA)*rf, P.green);

  // ── LEFT SIDE: PCIe Offload collides with RDMA MoE Dispatch/Combine ──
  const gpuBox = [165, 174, 210, 74] as const;
  const hostBox = [665, 174, 210, 74] as const;
  const nicBox = [415, 420, 210, 62] as const;
  const choke:XY = [520, 318];

  g.gradRect([gpuBox[0], gpuBox[1], gpuBox[2], gpuBox[3]], P.blue, P.bg, {a:skel*lf, line:P.cyan, st:2});
  ink(g, 'GPU HBM', gpuBox[0]+gpuBox[2]/2, gpuBox[1]+gpuBox[3]/2, 26, skel*lf, P.white);
  g.gradRect([hostBox[0], hostBox[1], hostBox[2], hostBox[3]], P.axis, P.bg, {a:skel*lf*.85, line:P.gloss, st:1.8});
  ink(g, 'Host RAM', hostBox[0]+hostBox[2]/2, hostBox[1]+hostBox[3]/2, 26, skel*lf, P.gloss);

  // PCIe highway routed down through the shared interconnect choke.
  const pcieLane = bezPts([270, 248], [270, 340], [430, 318], choke, 20)
    .concat(bezPts(choke, [610, 318], [770, 340], [770, 248], 20).slice(1));
  g.path(pcieLane, P.cyan, 3, Math.max(skel*.4, pcie)*lf, true, false, 6*pcie);
  ink(g, 'PCIe Offload', 520, 210, 24, pcie*lf, P.cyan);
  stream(g, f, at(b, 'pcie'), pcieLane, 96, 4, P.cyan, pcie*lf, 7);

  // RDMA MoE Dispatch / Combine crossing the exact same shared interconnect!
  const rdmaA = Math.max(rdma, fight*.6)*lf;
  if (rdmaA > .005) {
    g.gradRect([nicBox[0], nicBox[1], nicBox[2], nicBox[3]], P.coral, P.bg, {a:rdmaA, line:P.coral, st:2, glow:8*fight});
    ink(g, 'RDMA NIC', nicBox[0]+nicBox[2]/2, nicBox[1]+nicBox[3]/2, 24, rdmaA, P.white);
    const rdmaL = bezPts([230, 248], [230, 400], [360, 318], choke, 18)
      .concat(bezPts(choke, [520, 368], [520, 392], [520, 420], 12).slice(1));
    const rdmaR = bezPts([520, 420], [520, 370], [640, 340], [830, 396], 20);
    g.path(rdmaL, P.coral, 3.2, rdmaA, true, false, 8*fight);
    g.path(rdmaR, P.coral, 2.8, comb*lf, false, true, 6*comb);
    stream(g, f, at(b, 'rdma'), rdmaL, 76, 4, P.coral, rdmaA, 8);
    if (comb > .01) stream(g, f, at(b, 'combine'), rdmaR, 82, 3, P.coral, comb*lf, 7);
  }

  // Contention shockwave rings at choke point.
  if (fight > .01) {
    const pulse = .5+.5*Math.sin(f/8);
    g.dot(choke[0], choke[1], 18+10*pulse, P.coral, fight*lf*.38, false, 14);
    g.dot(choke[0], choke[1], 10, P.gold, fight*lf, true, 12);
    ink(g, 'Shared PCIe / HBM Contention · 争抢互连带宽', 520, 520, 24, on(b, 'bandwidth', 28)*lf, P.coral);
  }

  // Left bottom: rising activation peak curve under contention.
  const gx0 = 175, gx1 = 865, gyBase = 770, gyTop = 582;
  g.line([gx0, gyBase, gx1, gyBase], P.axis, 1.5, skel*lf, false, true);
  g.line([gx0, gyBase, gx0, gyTop], P.axis, 1.5, skel*lf, false, true);
  const peakPts:XY[] = [
    [gx0, gyBase-10], [270, gyBase-38], [365, gyBase-86], [460, gyBase-72],
    [560, gyBase-142], [655, gyBase-126], [760, gyBase-178], [gx1-12, gyBase-184],
  ];
  const trPeak = trace(peakPts, peak);
  if (trPeak.length >= 2) {
    g.poly([...trPeak, [trPeak[trPeak.length-1][0], gyBase], [gx0, gyBase]],
      {fill:P.coral, fill2:P.bg, a:lf, fillAlpha:.26, main:false});
    g.path(trPeak, P.coral, 4, lf, true, false, 10);
  }
  ink(g, 'High Peak Memory · 显存峰值飙升', 520, 816, 24, peak*lf, P.coral);

  // ── RIGHT SIDE: Phase 1 (On-chip recompute loop) -> Phase 2 (4-resource immediate free) ──
  const ph1 = Math.max(skel*.4, choose)*off(b, 'release', 28)*rf;
  if (ph1 > .005) {
    g.gradRect([1060, 260, 220, 82], P.blue, P.bg, {a:ph1, line:P.cyan, st:2});
    ink(g, 'Saved Input', 1170, 301, 24, ph1, P.white);
    g.gradRect([1510, 260, 230, 82], P.cyan, P.green, {a:ph1, line:P.white, st:1.6, glow:8*choose});
    ink(g, 'Activation', 1625, 301, 24, ph1, P.bg, 'center', 'anchor', 700);
    const arcPath = bezPts([1280, 301], [1360, 228], [1430, 228], [1510, 301], 24);
    g.path(arcPath, P.green, 3.2, ph1, true, false, 10*choose);
    stream(g, f, at(b, 'choose'), arcPath, 68, 3, P.green, ph1, 7);
    ink(g, 'Recompute On-Chip · 零主机搬运', 1400, 410, 26, ph1*choose, P.green);
  }

  // Phase 2: 4 Part-3 gradient lifetime tracks with instant-free gold sparks.
  if (rel > .005) {
    const items:readonly [string, string, number][] = [
      ['MoE Acts', 'moe', 310],
      ['FC1 Outputs', 'fc1', 268],
      ['EP Buffers', 'ep', 226],
      ['Perm Grads', 'perm', 184],
    ];
    items.forEach(([label, cue, len], i) => {
      const y = 198+i*76, q = on(b, cue, 34);
      const x0 = 1270, xEnd = x0+len;
      ink(g, label, x0-20, y, 24, rel*mix(.45, 1, q), P.white, 'right');
      g.line([x0, y, 1750, y], P.axis, 1.5, rel*.45, false, true);
      if (q > .01) {
        g.gradRect([x0, y-13, len*q, 26], P.cyan, P.green, {a:rel*q, line:P.white, st:1.2, glow:6*q});
        // Gold instant-free spark burst at last-use point.
        const burst = Math.sin(Math.PI*clamp((f-at(b, cue)-22)/34));
        if (burst > .01) {
          for (let j = 0; j < 6; j++) {
            const ang = j*Math.PI/3;
            g.line([xEnd+8*Math.cos(ang), y+8*Math.sin(ang),
              xEnd+(14+18*burst)*Math.cos(ang), y+(14+18*burst)*Math.sin(ang)], P.gold, 2.2, burst*rel);
          }
        }
        g.dot(xEnd, y, 6, P.gold, on(b, cue, 20)*rel, true, 8);
      }
    });
    ink(g, 'Immediate Free at Last Use · 用毕即释', 1400, 520, 24, on(b, 'last', 28)*rf, P.green);
  }

  // Right bottom: flat bounded activation profile + gold cooldown lookahead gate.
  const rx0 = 1055, rx1 = 1755;
  g.line([rx0, gyBase, rx1, gyBase], P.axis, 1.5, skel*rf, false, true);
  g.line([rx0, gyBase, rx0, gyTop], P.axis, 1.5, skel*rf, false, true);
  const flatPts:XY[] = [
    [rx0, gyBase-10], [1135, gyBase-48], [1205, gyBase-16], [1285, gyBase-52],
    [1355, gyBase-18], [1435, gyBase-50], [1505, gyBase-20], [1585, gyBase-46], [rx1-12, gyBase-46],
  ];
  const trFlat = trace(flatPts, Math.max(skel*.25, bound));
  if (trFlat.length >= 2) {
    g.poly([...trFlat, [trFlat[trFlat.length-1][0], gyBase], [rx0, gyBase]],
      {fill:P.green, fill2:P.bg, a:rf, fillAlpha:.24, main:false});
    g.path(trFlat, P.green, 4, rf, true, false, 10*bound);
  }
  // Gold bounded lookahead ceiling + vertical cooldown gate.
  if (cool > .01) {
    const gateX = 1585;
    g.line([rx0, gyBase-58, rx1-12, gyBase-58], P.gold, 2, cool*.75, false, false, true);
    g.line([gateX, gyTop+24, gateX, gyBase], P.gold, 3, cool, false, true, false, 10);
    ink(g, 'Lookahead Gate', gateX-12, gyTop+36, 20, cool, P.gold, 'right');
    // Pending host submissions pause cleanly behind the gold gate.
    for (let i = 0; i < 4; i++) {
      const pq = on(b, 'pending', 36+i*12);
      const px = mix(1420+i*28, gateX-24-i*26, pq);
      g.dot(px, gyBase-82, 6, P.gold, pq, true, 8);
    }
  }
  ink(g, 'Bounded Cooldown Lookahead · 冷却期前瞻限流', 1400, 816, 24, cool*rf, P.gold);
}

// ── 5.3 · Fig 7b UltraEP Async Replica Weights & DMA Copy Engines ───────────
export function ultra(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const comb = on(b, 'combined', 28);
  const fig = on(b, 'figure', 28);
  const deep = on(b, 'deep', 28);
  const wA = on(b, 'weights', 28);
  const peer = on(b, 'peer', 28);
  const gemm = on(b, 'gemm', 28);
  const chunk = on(b, 'chunk', 28);
  const grad = on(b, 'grad', 28);
  const dma = on(b, 'dma', 28);
  const bulk = on(b, 'bulk', 28);
  const delayed = on(b, 'delayed', 28);
  const drop = on(b, 'drop', 28);

  ink(g, 'Fig 7b · UltraEP Inside Combined F&B', 180, 88, 32, skel, P.white, 'left');
  ink(g, '热专家异步权重与 DMA 拷贝引擎归约', 1740, 88, 26, skel, P.gloss, 'right');

  // Top micro-batch pairing brackets.
  const X0 = 330, PITCH = 235, BW = 225, BH = 78;
  g.path([[X0, 174], [X0, 160], [X0+3*PITCH-10, 160], [X0+3*PITCH-10, 174]], P.coral, 1.8, Math.max(skel*.6, comb));
  ink(g, 'Micro-Batch 6 · Forward', X0+1.5*PITCH-5, 138, 24, Math.max(skel*.6, comb), P.coral);
  g.path([[X0+3*PITCH, 174], [X0+3*PITCH, 160], [X0+6*PITCH-10, 160], [X0+6*PITCH-10, 174]], P.lightCyan, 1.8, Math.max(skel*.6, fig));
  ink(g, 'Micro-Batch 1 · Backward', X0+4.5*PITCH-5, 138, 24, Math.max(skel*.6, fig), P.lightCyan);

  // Track 1: Compute Stream (always visible from fast skeleton).
  const Y1 = 200;
  ink(g, 'Compute', X0-24, Y1+BH/2, 26, skel, P.white, 'right');
  const ops:readonly [string, string, string, boolean][] = [
    ['Attn Fwd', P.coral, P.orange, true],
    ['MLP Bwd', P.blue, P.cyan, false],
    ['MLP Wgrad', P.blue, P.purple, false],
    ['MLP Fwd', P.coral, P.orange, true],
    ['Attn Bwd', P.blue, P.cyan, false],
    ['Attn Wgrad', P.blue, P.purple, false],
  ];
  ops.forEach(([name, c1, c2, isFwd], i) => {
    const x = X0+i*PITCH;
    const hiGemm = i === 3 && gemm > .05 ? 10*gemm : 0;
    const hiWgrad = i === 5 && delayed > .05 ? 10*delayed : 0;
    g.gradRect([x, Y1, BW, BH], c1, c2, {a:Math.max(skel*.82, comb), line:P.white, st:1.2, glow:Math.max(hiGemm, hiWgrad)});
    ink(g, name, x+BW/2, Y1+BH/2, 24, Math.max(skel*.82, comb), isFwd ? P.bg : P.white, 'center', 'anchor', 700);
  });

  // Mid-scene Phase A: Post-gating hot-expert fan-out & why original sync UltraEP conflicts with 1F1B.
  const fan = on(b, 'replicate', 28)*off(b, 'deep', 30);
  if (fan > .005) {
    const src:XY = [540, 486];
    const spread = between(b, 'replicate', 'gating');
    const syncA = on(b, 'sync', 28)*fan;
    const confA = on(b, 'conflict', 28)*fan;
    g.gradRect([360, 446, 180, 80], P.purple, P.magenta, {a:fan, line:P.white, st:1.5, glow:10*fan});
    ink(g, 'Hot Expert', 450, 486, 24, fan, P.bg, 'center', 'anchor', 700);
    for (let i = 0; i < 3; i++) {
      const ry = 382+104*i;
      const lane = hPath(src, [1110, ry], 26);
      g.path(trace(lane, Math.max(.2, spread)), P.purple, 2.8, fan, true, false, 6*fan);
      stream(g, f, at(b, 'gating')+10*i, lane, 84, 3, P.gold, on(b, 'gating', 24)*fan, 7);
      g.gradRect([1115, ry-30, 195, 60], P.purple, P.bg, {a:fan, line:P.purple, st:1.8});
      ink(g, 'Replica '+String(i+1), 1212, ry, 22, fan, P.white);
    }
    if (syncA > .01) {
      g.line([835, 344, 835, 636], P.coral, 4, syncA, false, true, true, 12*confA);
      ink(g, 'Sync Copy Blocks 1F1B · 同步拷贝阻塞关键路径', 835, 676, 26, Math.max(syncA, confA), P.coral);
    }
  }

  // Track 2: DeepEP Comm Stream (from `deep`).
  const Y2 = 354, H2 = 66;
  if (deep > .005) {
    ink(g, 'DeepEP', X0-24, Y2+H2/2, 26, deep, P.lightCyan, 'right');
    const comms:readonly [number, number, string][] = [
      [X0+110, 210, 'Combine'],
      [X0+430, 220, 'Dispatch'],
      [X0+820, 210, 'Combine'],
      [X0+1140, 220, 'Dispatch'],
    ];
    for (const [cx, cw, label] of comms) {
      g.gradRect([cx, Y2, cw, H2], P.blue, P.bg, {a:deep*.9, line:P.lightCyan, st:1.6});
      ink(g, label, cx+cw/2, Y2+H2/2, 23, deep, P.lightCyan);
    }
  }

  // Track 3: UltraEP Copy-Engine Stream (from `restructure` / `weights`).
  const Y3 = 502, H3 = 76;
  const u3 = Math.max(on(b, 'restructure', 28), wA);
  if (u3 > .005) {
    ink(g, 'UltraEP', X0-24, Y3+H3/2-21, 25, u3, P.gold, 'right');
    ink(g, 'Copy Engines', X0-24, Y3+H3/2+23, 20, u3, P.gloss, 'right');

    // 1) Async replica weight transfer directly underneath Attn Fwd.
    if (wA > .005) {
      g.gradRect([X0, Y3, BW, H3], P.gold, P.orange, {a:wA, line:P.white, st:1.5, glow:10*on(b, 'async', 24)});
      ink(g, 'Async Weights', X0+BW/2, Y3+H3/2, 23, wA, P.bg, 'center', 'anchor', 700);
      const wLane:XY[] = [[X0+10, Y3+H3+16], [X0+BW-10, Y3+H3+16]];
      g.path(wLane, P.gold, 2, wA*.7);
      stream(g, f, at(b, 'async'), wLane, 68, 3, P.gold, on(b, 'async', 24), 6);
    }

    // Per-peer release / acquire gate + glowing S-ribbon linking weights to Expert GEMM (MLP Fwd).
    if (peer > .005) {
      const gx = X0+BW+8;
      g.line([gx, Y3-24, gx, Y3+H3+20], P.gold, 3, peer, false, true, true, 10);
      if (gemm > .005) {
        g.zoomRibbon([X0, X0+BW, Y3], [X0+3*PITCH, X0+3*PITCH+BW, Y1+BH], P.gold,
          {fill2:P.orange, line:P.gold, st:1.4, a:gemm*.72, fillAlpha:.12, t:gemm});
      }
      ink(g, 'Per-Peer Release / Acquire → Expert GEMM', X0+240, 728, 24, peer, P.gold);
    }

    // 2) Chunked replica gradient reduction via GPU DMA copy engines under Attn Bwd + Attn Wgrad.
    const rX = X0+4*PITCH, rW = 2*PITCH-10;
    if (chunk > .005) {
      intervals(g, [rX, Y3, rW, H3], 6, chunk, {
        c1:P.gold, c2:P.orange, hi1:P.gold, hi2:P.green, base:.35,
        lit:i => grad*clamp(on(b, 'grad', 36)*6-i), glow:10*dma,
      });
      ink(g, 'Chunked Replica Grad Reduction', rX+rW/2, Y3+H3/2, 23, grad, P.bg, 'center', 'anchor', 700);
      if (bulk > .005) {
        const dmaLane:XY[] = [[rX+10, Y3+H3+16], [rX+rW-10, Y3+H3+16]];
        g.path(dmaLane, P.green, 2, bulk*.75);
        stream(g, f, at(b, 'bulk'), dmaLane, 64, 5, P.gold, bulk, 6);
      }
      if (delayed > .005) {
        g.zoomRibbon([rX, rX+rW, Y3], [rX, rX+rW, Y1+BH], P.green,
          {fill2:P.cyan, line:P.green, st:1.2, a:delayed*.65, fillAlpha:.11, t:delayed});
      }
      ink(g, 'GPU DMA Copy Engines · Async Bulk-Copy', rX+rW/2, 728, 24, dma, P.lightCyan);
    }

    // 3) Cross-rank clear wait eliminated at far right.
    if (drop > .005) {
      const dx = X0+6*PITCH+12;
      g.line([dx, Y3+10, dx, Y3+H3-10], P.coral, 2.5, drop*.5, false, false, true);
      check(g, dx+26, Y3+H3/2, 26, P.green, drop);
      ink(g, 'Compatible with Delayed Wgrad · 消除跨卡清空长尾等待', 960, 804, 26, drop, P.green);
    }
  }

  // Shared timeline rail (always keeps main bbox tall and anchored).
  rail(g, X0, X0+6*PITCH-10, 654, Math.max(skel*.6, deep, u3));
}
