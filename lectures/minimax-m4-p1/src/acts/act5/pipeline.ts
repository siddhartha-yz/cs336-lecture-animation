// Act 5.1–5.3 · Pure 3B1B Matte Vector Implementation:
// s01: Fig 7a Decoupled ViT & Interleaved Combined-1F1B (PP=4, VPP=2, 8 micro-batches)
// s02: Selective Recomputation vs Activation Offloading (PCIe/RDMA contention & immediate free)
// s03: Fig 7b UltraEP Async Replica Weights & DMA Copy-Engine Gradient Reduction
import {
  Clock, Stage, P, at, braceH, cell, cite, clamp, col, dimTo, ease,
  hGrid, hPath, ink, matte, mix, on, rail, streamDots, surround, tex, type XY,
} from './kit';

// ── s01 · decoupled_vit_combined_1f1b_fig7a ──────────────────────────────────
export function schedule(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const figA = on(b, 'fig', 30);
  const decA = on(b, 'decouple', 32);
  const repA = on(b, 'replicate', 30);
  const visA = on(b, 'vision', 34);
  const batA = on(b, 'batch', 28);
  const pipA = on(b, 'pipeline', 36);
  const recA = on(b, 'recompute', 32);
  const bwdA = on(b, 'backward', 30);
  const ovlA = on(b, 'overlap', 32);
  const gatA = on(b, 'gather', 28);
  const redA = on(b, 'reduce', 28);
  const intA = on(b, 'interleave', 32);
  const cmbA = on(b, 'combined', 32);
  const ppA = on(b, 'pp', 28);
  const epA = on(b, 'ep', 28);
  const cpA = on(b, 'cp', 28);

  // Subtle breathing camera
  g.camera(mix(1.0, 1.018, ease(f/2332)), 0, 0, [960, 470]);

  // Quiet empirical citation (no pill, no border)
  cite(g, 'Fig 7a', figA);

  // Centered floating concept equation directly on pure black
  const eqMain = `${col(P.green, '\\text{ViT}_{\\text{fwd}}')}\\;\\longrightarrow\\;${col(P.cyan, '\\text{Combined-1F1B}')}\\;\\longrightarrow\\;${col(P.green, '\\text{ViT}_{\\text{bwd}}')}\\;\\parallel\\;${col(P.gold, '\\text{DP}')}`;
  tex(g, eqMain, 960, 88, 38, {a:Math.max(intro*.85, decA), write:on(b, 'chapter', 48)});

  // Spotlight envelopes across the 3 phases of the step
  // 1) ViT Fwd active during replicate..pipeline
  const inVitFwd = repA*(1-pipA*.65) + (1-repA)*.65;
  // 2) ViT Bwd + DP Overlap active during recompute..interleave
  const inTail = recA*(1-intA*.72);
  // 3) LLM Combined-1F1B active during pipeline..recompute and again from interleave onward
  const inLlm = Math.max(pipA*(1-recA*.72), intA);

  const aVit = dimTo(Math.max(inVitFwd, 1-decA*.3), .34);
  const aLlm = dimTo(inLlm, .30);
  const aTail = dimTo(Math.max(inTail, intA*.45), .30);

  // Layout for 4 Rank timelines (Rank 0..3)
  const X0 = 230, X1 = 1755;
  const Y0 = 225, ROW_STEP = 122, RH = 74;
  const rankY = (r:number) => Y0 + r*ROW_STEP;

  // Quiet horizontal guide hairlines + Rank labels
  for (let r = 0; r < 4; r++) {
    const y = rankY(r);
    const ra = intro*clamp((f-r*5)/24);
    g.line([X0, y+RH+6, X1, y+RH+6], P.axis, 1, ra*.32, false, true);
    ink(g, `Rank ${r}`, X0-24, y+RH/2, 24, ra*.92, P.gloss, 'right', 'number');
  }
  // Time axis rail at bottom of timelines
  rail(g, X0, X1, Y0+3*ROW_STEP+RH+28, intro*.75, P.axis);
  ink(g, 'Time', X1-8, Y0+3*ROW_STEP+RH+52, 20, intro*.65, P.gloss, 'right');

  // ── Zone 1: Replicated ViT Forward across all 4 ranks (x = 242..396) ──────
  const VX = 242, VW = 154;
  for (let r = 0; r < 4; r++) {
    const y = rankY(r);
    const sweep = ease((f - at(b, 'vision') - r*4)/30);
    const w = mix(VW*.35, VW, Math.max(sweep, repA*.35));
    const al = Math.max(intro*.28, repA)*aVit;
    matte(g, [VX, y, w, RH], P.green, al, {fillAlpha:.84});
    if (w > 110) ink(g, 'ViT fwd', VX+w/2, y+RH/2, 22, al*clamp((w-100)/40), P.bg, 'center', 'anchor', 700);
  }
  // Vertical decoupling seam between ViT and LLM
  if (decA > .01) {
    const sx = 412;
    g.line([sx, Y0-28, sx, Y0+3*ROW_STEP+RH+14], P.gold, 1.5, decA*.72, false, false, true);
    ink(g, '解耦边界 · Decoupled', sx, Y0-46, 20, decA*.90, P.gold);
  }
  // Global batch callout under ViT Fwd
  if (batA > .01 && intA < .95) {
    const ba = batA*(1-intA*.75);
    braceH(g, VX, VX+VW, Y0+3*ROW_STEP+RH+14, 1, P.green, ba);
    ink(g, 'Global Batch', VX+VW/2, Y0+3*ROW_STEP+RH+54, 21, ba, P.green);
  }

  // ── Zone 2: LLM Interleaved Combined-1F1B (x = 430..1310) ────────────────
  const LX = 430, CW = 56, GAP = 4, STEP = CW+GAP; // 14 slots => 836px -> x=1266
  // Authentic PP=4, VPP=2 staggered pattern: warmup F (coral), steady F&B (split coral/cyan), cooldown B (cyan)
  for (let r = 0; r < 4; r++) {
    const y = rankY(r);
    const warmStart = r;
    const warmLen = 4 - r; // Rank 0: 4 warmup slots, Rank 3: 1 warmup slot
    const steadyLen = 6;
    const coolLen = r + 1;
    for (let s = 0; s < 14; s++) {
      const slotA = pipA*clamp((f - at(b, 'pipeline') - (s*4 + r*3))/22);
      if (slotA <= .005) continue;
      const bx = LX + s*STEP;
      const al = slotA*aLlm;
      if (s >= warmStart && s < warmStart+warmLen) {
        // Warmup Forward (matte coral)
        matte(g, [bx, y, CW, RH], P.coral, al, {fillAlpha:.84});
        ink(g, 'F', bx+CW/2, y+RH/2, 22, al, P.white, 'center', 'anchor', 700);
      } else if (s >= warmStart+warmLen && s < warmStart+warmLen+steadyLen) {
        // Steady-state Combined F&B (upper coral F, lower cyan B, crisp 1px white horizontal divider)
        const hh = RH/2;
        matte(g, [bx, y, CW, hh], P.coral, al, {fillAlpha:.86});
        matte(g, [bx, y+hh, CW, hh], P.cyan, al, {fillAlpha:.86});
        ink(g, 'F', bx+CW/2, y+hh/2, 20, al, P.white, 'center', 'anchor', 700);
        ink(g, 'B', bx+CW/2, y+hh+hh/2, 20, al, P.bg, 'center', 'anchor', 700);
      } else if (s >= warmStart+warmLen+steadyLen && s < warmStart+warmLen+steadyLen+coolLen) {
        // Cooldown Backward (matte cyan)
        matte(g, [bx, y, CW, RH], P.cyan, al, {fillAlpha:.84});
        ink(g, 'B', bx+CW/2, y+RH/2, 22, al, P.bg, 'center', 'anchor', 700);
      }
    }
  }

  // SurroundingRectangle spotlighting one merged F&B brick when combined-1F1B is explained
  if (cmbA > .01) {
    const hiX = LX + 5*STEP, hiY = rankY(1);
    surround(g, [hiX-5, hiY-5, CW+10, RH+10], P.gold, cmbA*.95, 1.8);
    ink(g, '合并 F&B', hiX+CW/2, Y0-46, 22, cmbA, P.gold);
    g.line([hiX+CW/2, Y0-30, hiX+CW/2, hiY-8], P.gold, 1.4, cmbA*.85, true);
  }

  // ── Zone 3: ViT Recomp + Bwd overlapping DP All-Gather & Grad-Reduce ─────
  const TX = 1308, TW = 290;
  for (let r = 0; r < 4; r++) {
    const y = rankY(r);
    const al = recA*aTail;
    if (al <= .004) continue;
    // Upper half: ViT Recompute + Backward (matte green)
    const uh = 35;
    matte(g, [TX, y, TW, uh], P.green, al, {fillAlpha:.85});
    ink(g, 'ViT Recomp', TX+TW/2, y+uh/2, 20, al*(1-bwdA), P.bg, 'center', 'anchor', 700);
    ink(g, 'ViT Recomp + Bwd', TX+TW/2, y+uh/2, 20, al*bwdA, P.bg, 'center', 'anchor', 700);

    // Lower half: Concurrent LLM DP All-Gather (gold) + Grad-Reduce (purple)
    const lh = 35, ly = y+uh+4;
    const gA = gatA*aTail;
    const rA = redA*aTail;
    if (gA > .004) {
      matte(g, [TX, ly, 138, lh], P.gold, gA, {fillAlpha:.86});
      ink(g, 'All-Gather', TX+69, ly+lh/2, 20, gA, P.bg, 'center', 'anchor', 700);
    }
    if (rA > .004) {
      matte(g, [TX+144, ly, 146, lh], P.purple, rA, {fillAlpha:.86});
      ink(g, 'Grad-Reduce', TX+144+73, ly+lh/2, 20, rA, P.white, 'center', 'anchor', 700);
    }

    // Optimizer step at far right (crisp hollow cell on pure black)
    const optA = bwdA*aTail*.85;
    if (optA > .004) {
      cell(g, [1620, y, 114, RH], optA, {line:P.gold, st:1.4});
      ink(g, 'Opt', 1620+57, y+RH/2, 22, optA, P.gold);
    }
  }
  if (ovlA > .01) {
    ink(g, '重叠通信 · DP Overlap', TX+TW/2, Y0-46, 21, ovlA*aTail, P.gold);
  }

  // Bottom clean LaTeX summary under LLM zone (PP=4, VPP=2, 8 micro-batches + EP, CP)
  if (ppA > .01) {
    braceH(g, LX, LX+14*STEP-GAP, Y0+3*ROW_STEP+RH+14, 1, P.cyan, ppA*.9);
    const paramTex = `\\text{PP}=4,\\;\\text{VPP}=2,\\;8\\text{ micro-batches}` +
      (epA > .01 ? `\\;+\\;${col(P.gold, '\\text{EP}')}` : '') +
      (cpA > .01 ? `\\;+\\;${col(P.green, '\\text{CP}')}` : '');
    tex(g, paramTex, (LX+LX+14*STEP)/2, Y0+3*ROW_STEP+RH+62, 28, {a:ppA, color:P.white});
  }
}

// ── s02 · selective_recompute_over_offload ───────────────────────────────────
export function memory(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const offA = on(b, 'offload', 30);
  const recA = on(b, 'recompute', 30);
  const choA = on(b, 'choose', 32);
  const pcieA = on(b, 'pcie', 28);
  const fightA = on(b, 'fight', 28);
  const rdmaA = on(b, 'rdma', 28);
  const bwA = on(b, 'bandwidth', 28);
  const peakA = on(b, 'peak', 30);
  const relA = on(b, 'release', 30);
  const moeA = on(b, 'moe', 26);
  const fc1A = on(b, 'fc1', 26);
  const epA = on(b, 'ep', 26);
  const permA = on(b, 'perm', 26);
  const lastA = on(b, 'last', 26);
  const bndA = on(b, 'bound', 30);
  const coolA = on(b, 'cool', 28);

  // Centered floating comparison equation on pure black
  const topTex = `${col(P.green, '\\text{Selective Recompute}')}\\;\\succ\\;${col(P.coral, '\\text{Activation Offload}')}`;
  tex(g, topTex, 960, 86, 40, {a:Math.max(intro*.75, choA), write:on(b, 'memory', 44)});

  // Spotlight: left side active during offload..bandwidth, then dims cleanly when peak/release takes over
  const leftFocus = Math.max(offA*(1-peakA*.72), fightA*(1-peakA*.72));
  const rightFocus = Math.max(recA*(1-pcieA*.65), peakA);
  const aL = intro*dimTo(leftFocus, .28);
  const aR = intro*dimTo(rightFocus, .30);

  // Quiet single vertical hairline divider (NO boxes!)
  g.line([960, 175, 960, 815], P.axis, 1, intro*.35);

  // ── LEFT SIDE: Host Offload Fighting MoE RDMA on Shared PCIe/HBM ─────────
  ink(g, '激活卸载 · Host Offload', 520, 178, 28, aL, P.coral);

  // Three clean hollow vector nodes directly on pure black
  const hostBox:[number,number,number,number] = [235, 240, 210, 74];
  const gpuBox:[number,number,number,number] = [235, 595, 210, 78];
  const nicBox:[number,number,number,number] = [660, 595, 210, 78];

  cell(g, hostBox, aL, {line:P.gloss, st:1.4});
  ink(g, 'Host DRAM', hostBox[0]+105, hostBox[1]+37, 23, aL, P.white);

  cell(g, gpuBox, aL, {line:P.cyan, st:1.6});
  ink(g, 'GPU HBM', gpuBox[0]+105, gpuBox[1]+39, 24, aL, P.cyan);

  cell(g, nicBox, aL*Math.max(.35, rdmaA), {line:P.coral, st:1.6});
  ink(g, 'RDMA NIC', nicBox[0]+105, nicBox[1]+39, 24, aL*Math.max(.35, rdmaA), P.coral);

  // Shared PCIe / Interconnect bus paths
  const pOffload:XY[] = hPath([340, 595], [340, 314]);

  // Draw crisp PCIe vertical lane (GPU <-> Host)
  g.line([340, 595, 340, 314], P.blue, 2.5, aL*Math.max(.35, pcieA), true, true);
  ink(g, 'PCIe Offload', 230, 455, 21, aL*pcieA, P.lightCyan, 'center');

  // Shared interconnect horizontal bar
  g.line([340, 455, 765, 455], P.axis, 2.5, aL*Math.max(.3, rdmaA), false, true);
  g.line([765, 455, 765, 595], P.coral, 2.5, aL*rdmaA, true, true);

  // Travelling matte dots: offload stream vs RDMA MoE dispatch/combine stream
  if (pcieA > .05) {
    streamDots(g, f, at(b, 'pcie'), pOffload, 52, 3, P.lightCyan, aL*pcieA, 5.5);
  }
  if (rdmaA > .05) {
    const rdmaLine:XY[] = [[340, 595], [340, 455], [765, 455], [765, 595]];
    streamDots(g, f, at(b, 'rdma'), rdmaLine, 48, 4, P.coral, aL*rdmaA, 5.5);
    ink(g, 'MoE Dispatch / Combine', 710, 420, 21, aL*rdmaA, P.coral);
  }

  // Contention clash marker at the shared bus junction
  if (fightA > .01) {
    const jx = 340, jy = 455;
    const pulse = 1 + .12*Math.sin(f*.14);
    const sz = 16*pulse;
    g.line([jx-sz, jy-sz, jx+sz, jy+sz], P.coral, 3.2, aL*fightA);
    g.line([jx-sz, jy+sz, jx+sz, jy-sz], P.coral, 3.2, aL*fightA);
    surround(g, [jx-34, jy-34, 68, 68], P.coral, aL*fightA*.9, 1.6);
    ink(g, '带宽争抢 · Contention', 525, 365, 22, aL*fightA, P.coral);
  }
  if (bwA > .01) {
    // Simple matte utilization choke bar beneath left diagram
    const bx = 235, by = 735, bw = 635, bh = 28;
    cell(g, [bx, by, bw, bh], aL*bwA, {line:P.axis, st:1.2});
    matte(g, [bx, by, bw*.52, bh], P.lightCyan, aL*bwA, {fillAlpha:.82});
    matte(g, [bx+bw*.52, by, bw*.48, bh], P.coral, aL*bwA, {fillAlpha:.82});
    ink(g, 'Shared Interconnect + HBM BW', bx+bw/2, by+52, 21, aL*bwA, P.gloss);
  }

  // ── RIGHT SIDE: Selective Recomputation + Immediate Free + Bounded Lookahead
  ink(g, '选择性重算 · Selective Recompute', 1410, 178, 28, aR, P.green);

  // Live Peak HBM Curve directly on clean matte axes (x = 1055..1765, y = 235..465)
  const GX0 = 1055, GX1 = 1765, GY0 = 235, GY1 = 465;
  hGrid(g, GX0, GX1, [275, 325, 375, 425], aR);
  g.line([GX0, GY0, GX0, GY1], P.white, 1.5, aR*.85, false, true);
  g.line([GX0, GY1, GX1, GY1], P.white, 1.5, aR*.85, false, true);
  ink(g, 'HBM', GX0-14, GY0+12, 20, aR*.85, P.gloss, 'right');

  // Dashed reference peak without immediate free
  g.line([GX0, 268, GX1, 268], P.coral, 1.4, aR*Math.max(.3, peakA)*.7, false, false, true);
  ink(g, 'Naive Peak', GX1-8, 250, 20, aR*Math.max(.3, peakA)*.8, P.coral, 'right');

  // Progressive memory curve that visibly drops as the 4 tensors are freed + cooldown bounded
  const dropFactor = .25*moeA + .25*fc1A + .25*epA + .25*permA;
  const curvePts:XY[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const u = i/N;
    const x = mix(GX0, GX1, u);
    // Warmup rise -> steady plateau -> cooldown tail
    const baseRise = Math.min(1, u/.22);
    const coolZone = clamp((u-.72)/.28);
    // Without bounded lookahead, cooldown has a pending-allocation bump; with bound, it drops flat!
    const bump = Math.sin(coolZone*Math.PI)*.28*(1-bndA);
    const naiveLevel = .78*baseRise + bump - .16*coolZone*bndA;
    const freedLevel = naiveLevel*(1 - .42*dropFactor*clamp((u-.15)/.35));
    const y = mix(GY1-10, GY0+24, clamp(freedLevel));
    curvePts.push([x, y]);
  }
  const curveDraw = Math.max(recA, peakA);
  if (curveDraw > .01) {
    // Matte translucent area fill under curve + crisp green stroke
    const polyPts:XY[] = [[GX0, GY1], ...curvePts, [GX1, GY1]];
    g.poly(polyPts, {fill:P.green, st:0, a:aR*curveDraw, fillAlpha:.22, main:true});
    g.path(curvePts, P.green, 2.8, aR*curveDraw, true);
  }

  // Cooldown Bounded Host Submission Lookahead gate at right end of curve
  if (bndA > .01) {
    const gx = mix(GX0, GX1, .72);
    g.line([gx, GY0+14, gx, GY1], P.gold, 1.8, aR*bndA, false, false, true);
    ink(g, 'Bounded Lookahead', (gx+GX1)/2, GY0+30, 20, aR*bndA, P.gold);
    if (coolA > .01) {
      ink(g, '冷却限流 · 0 Queue Pileup', (gx+GX1)/2, GY1-26, 20, aR*coolA, P.green);
    }
  }

  // 4 Immediate-Free Tensor Lifetime Bars below the curve (y = 525..785)
  const tensors:readonly [string, number, string][] = [
    ['MoE Activations', moeA, P.cyan],
    ['FC1 Outputs', fc1A, P.blue],
    ['EP Comm Buffers', epA, P.lightCyan],
    ['Permutation Grads', permA, P.green],
  ];
  const BX0 = 1295, BMAX = 445, BH = 36, BGAP = 62;
  if (relA > .01) {
    ink(g, '用毕即释 · Immediate Free', GX0, 504, 22, aR*relA, P.white, 'left');
    tensors.forEach(([label, tA, colFill], i) => {
      const y = 532 + i*BGAP;
      const al = aR*relA*dimTo(tA, .32);
      ink(g, label, BX0-18, y+BH/2, 21, al, P.gloss, 'right');
      // Dashed ghost showing old long lifetime
      cell(g, [BX0, y, BMAX, BH], al*.42, {line:P.axis, st:1, dashed:true});
      // Active matte bar shrinks cleanly right after last use
      const liveW = mix(BMAX, BMAX*(.32 + .05*i), tA*Math.max(.55, lastA));
      matte(g, [BX0, y, liveW, BH], colFill, al, {fillAlpha:.84});
      // Crisp white release tick at exact right edge of shortened bar
      if (tA > .2) {
        const rx = BX0+liveW;
        g.line([rx, y-6, rx, y+BH+6], P.gold, 2, al*tA);
        ink(g, 'Free', rx+14, y+BH/2, 20, al*tA, P.gold, 'left');
      }
    });
  }
}

// ── s03 · ultraep_async_weight_and_dma_fig7b ─────────────────────────────────
export function ultra(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const figA = on(b, 'figure', 28);
  const ultA = on(b, 'ultra', 30);
  const repA = on(b, 'replicate', 30);
  const syncA = on(b, 'sync', 28);
  const confA = on(b, 'conflict', 28);
  const deepA = on(b, 'deep', 30);
  const resA = on(b, 'restructure', 34);
  const wgtA = on(b, 'weights', 30);
  const asyA = on(b, 'async', 28);
  const peerA = on(b, 'peer', 30);
  const gemmA = on(b, 'gemm', 28);
  const chkA = on(b, 'chunk', 30);
  const grdA = on(b, 'grad', 30);
  const dmaA = on(b, 'dma', 28);
  const bulkA = on(b, 'bulk', 28);
  const delA = on(b, 'delayed', 28);
  const dropA = on(b, 'drop', 32);

  cite(g, 'Fig 7b', figA);

  // Centered floating concept title on pure black
  const topTex = `\\text{UltraEP}\\;:\\;${col(P.gold, '\\text{Async Weights}')}\\;+\\;${col(P.green, '\\text{DMA Bulk-Copy Reduce}')}`;
  tex(g, topTex, 960, 86, 38, {a:Math.max(intro*.8, ultA), write:on(b, 'combined', 44)});

  // 3 Clean Horizontal Stream Timelines (x = 285..1745)
  const X0 = 285, X1 = 1745;
  const Y1 = 235, H1 = 84;   // Compute Stream
  const Y2 = 415, H2 = 74;   // DeepEP Comm Stream
  const Y3 = 585, H3 = 80;   // UltraEP Stream (Copy Engines)

  // Quiet track hairlines + left track labels
  const tracks:readonly [string, number, number, string, number][] = [
    ['Compute', Y1, H1, P.white, intro],
    ['DeepEP Comm', Y2, H2, P.lightCyan, Math.max(intro*.35, deepA)],
    ['UltraEP · DMA', Y3, H3, P.gold, Math.max(intro*.35, ultA)],
  ];
  for (const [label, ty, th, colInk, ta] of tracks) {
    g.line([X0, ty+th+8, X1, ty+th+8], P.axis, 1, ta*.32, false, true);
    ink(g, label, X0-24, ty+th/2, 23, ta*.92, colInk, 'right');
  }
  rail(g, X0, X1, Y3+H3+34, intro*.75, P.axis);

  // ── Track 1: 6 Combined F&B Compute Blocks (MB6 Fwd + MB1 Bwd) ───────────
  const BW = 232, GAP = 12, BSTEP = BW+GAP;
  const compBlocks:readonly [string, string, string, string][] = [
    ['Attn Fwd', 'MB 6', P.blue, P.white],
    ['MLP Bwd', 'MB 1', P.cyan, P.bg],
    ['MLP Wgrad', 'MB 1', P.lightCyan, P.bg],
    ['MLP Fwd', 'Expert GEMM', P.coral, P.white],
    ['Attn Bwd', 'MB 1', P.blue, P.white],
    ['Attn Wgrad', 'MB 1', P.lightCyan, P.bg],
  ];
  // Compute blocks dim gracefully when DMA track is spotlighted, except Expert GEMM during peer/gemm
  const compBaseA = dimTo(1 - resA*.55, .44);
  compBlocks.forEach(([title, sub, fill, fg], i) => {
    const bx = X0 + i*BSTEP;
    const isGemm = i === 3;
    const isAttnFwd = i === 0;
    const isAttnBwd = i >= 4;
    const spot = isGemm ? Math.max(compBaseA, gemmA*(1-chkA*.65))
      : isAttnFwd ? Math.max(compBaseA, asyA*(1-chkA*.65))
      : isAttnBwd ? Math.max(compBaseA, dmaA)
      : compBaseA;
    const al = intro*clamp((f - i*8)/26)*spot;
    matte(g, [bx, Y1, BW, H1], fill, al, {fillAlpha:.86});
    ink(g, title, bx+BW/2, Y1+29, 23, al, fg, 'center', 'anchor', 700);
    ink(g, sub, bx+BW/2, Y1+60, 20, al*.88, fg);
  });

  // Spotlight SurroundingRectangle around Expert GEMM when release/acquire arrives
  if (gemmA > .01) {
    const gx = X0 + 3*BSTEP;
    const ga = gemmA*(1-chkA*.75);
    surround(g, [gx-5, Y1-5, BW+10, H1+10], P.gold, ga, 1.8);
  }

  // ── Early Phase: Original Synchronous UltraEP Conflict (before restructure) ─
  const conflictEnv = syncA*(1-resA);
  if (conflictEnv > .01) {
    // Show synchronous stall blocking MLP Fwd on Track 3
    const sx = X0 + 2*BSTEP + 80, sw = 270;
    cell(g, [sx, Y3, sw, H3], conflictEnv*.95, {line:P.coral, st:1.8, dashed:true});
    ink(g, 'Sync Copy Conflict', sx+sw/2, Y3+H3/2, 22, conflictEnv, P.coral);
    // Dashed conflict line hitting MLP Fwd
    const mx = X0 + 3*BSTEP + BW/2;
    g.line([sx+sw/2, Y3, mx, Y1+H1], P.coral, 2, conflictEnv*confA, true, false, true);
    ink(g, '卡住关键路径 · Stalls 1F1B', mx, Y2+H2/2, 22, conflictEnv*confA, P.coral);
  }

  // Hot-expert replication visual cue (dynamic post-gating load -> replica)
  if (repA > .01 && resA < .95) {
    const ra = repA*(1-resA);
    const ex = X0 + 40, ey = Y3+12;
    matte(g, [ex, ey, 165, 56], P.purple, ra, {fillAlpha:.84});
    ink(g, 'Hot Expert', ex+82, ey+28, 21, ra, P.white, 'center', 'anchor', 700);
    g.bezier([ex+165, ey+28], [ex+245, ey+8], [ex+245, ey+48], [ex+320, ey+28], P.gold, {st:2, a:ra, arrow:true});
    matte(g, [ex+325, ey, 165, 56], P.gold, ra, {fillAlpha:.86});
    ink(g, 'Replica', ex+325+82, ey+28, 21, ra, P.bg, 'center', 'anchor', 700);
  }

  // ── Track 2: DeepEP Comm Stream (Combine / Dispatch) ─────────────────────
  if (deepA > .01) {
    const dSpot = dimTo(deepA*(1-wgtA*.55) + wgtA*.35, .42);
    const c1x = X0 + 30, c1w = 340;
    const c2x = X0 + 2*BSTEP + 70, c2w = 340;
    const c3x = X0 + 4*BSTEP + 20, c3w = 330;
    matte(g, [c1x, Y2, c1w, H2], P.purple, deepA*dSpot, {fillAlpha:.80});
    ink(g, 'DeepEP Dispatch / Combine', c1x+c1w/2, Y2+H2/2, 20, deepA*dSpot, P.white);
    matte(g, [c2x, Y2, c2w, H2], P.magenta, deepA*dSpot, {fillAlpha:.80});
    ink(g, 'DeepEP Dispatch', c2x+c2w/2, Y2+H2/2, 20, deepA*dSpot, P.white);
    matte(g, [c3x, Y2, c3w, H2], P.purple, deepA*dSpot, {fillAlpha:.80});
    ink(g, 'DeepEP Combine', c3x+c3w/2, Y2+H2/2, 20, deepA*dSpot, P.white);
  }

  // ── Track 3 (Restructured): Async Replica Weights + DMA Bulk-Copy Reduce ─
  if (wgtA > .01) {
    const wSpot = dimTo(wgtA*(1-chkA*.45) + chkA*.35, .48);
    // Async replica weights stream under Attn Fwd
    const wx = X0, ww = BW;
    matte(g, [wx, Y3, ww, H3], P.gold, wgtA*wSpot, {fillAlpha:.88});
    ink(g, 'Replica Weights', wx+ww/2, Y3+27, 21, wgtA*wSpot, P.bg, 'center', 'anchor', 700);
    ink(g, '异步权重 · Async', wx+ww/2, Y3+57, 20, wgtA*wSpot, P.bg);

    // Per-peer release/acquire curve from end of Replica Weights to start of Expert GEMM
    if (peerA > .01) {
      const p0:XY = [wx+ww, Y3+H3/2];
      const p1:XY = [X0+3*BSTEP, Y1+H1];
      const c1:XY = [wx+ww+150, Y3+H3/2];
      const c2:XY = [X0+3*BSTEP-60, Y1+H1+130];
      g.bezier(p0, c1, c2, p1, P.gold, {st:2.4, a:peerA*wSpot, t:peerA, arrow:true});
      // Crisp small release/acquire diamond at midpoint
      const mid:XY = [X0+2*BSTEP-18, Y2+H2+48];
      g.poly([[mid[0], mid[1]-9], [mid[0]+9, mid[1]], [mid[0], mid[1]+9], [mid[0]-9, mid[1]]],
        {fill:P.gold, line:P.white, st:1.2, a:peerA*wSpot, main:false});
      ink(g, 'Per-Peer Release / Acquire', mid[0]+18, mid[1], 20, peerA*wSpot, P.gold, 'left');
      // Travelling matte pulse along the release-acquire arc
      streamDots(g, f, at(b, 'peer'), [p0, [mix(p0[0], p1[0], .35), mix(p0[1], p1[1], .2)], [mix(p0[0], p1[0], .72), mix(p0[1], p1[1], .55)], p1], 64, 2, P.gold, peerA*wSpot, 5);
    }
  }

  // Chunked DMA Copy-Engine Replica Gradient Reduction under Attn Bwd + Attn Wgrad
  if (chkA > .01) {
    const dx0 = X0 + 4*BSTEP;
    const totalW = 2*BW + GAP;
    const chunks = 5;
    const cw = (totalW - (chunks-1)*6)/chunks;
    for (let k = 0; k < chunks; k++) {
      const ca = chkA*clamp((f - at(b, 'chunk') - k*7)/22);
      const cx = dx0 + k*(cw+6);
      matte(g, [cx, Y3, cw, H3], P.green, ca, {fillAlpha:.86});
      ink(g, `C${k+1}`, cx+cw/2, Y3+H3/2, 20, ca, P.bg, 'center', 'anchor', 700);
    }
    if (dmaA > .01) {
      braceH(g, dx0, dx0+totalW, Y3+H3+10, 1, P.green, dmaA);
      ink(g, 'GPU DMA Copy Engines · Async Bulk-Copy', dx0+totalW/2, Y3+H3+52, 21, dmaA*(1-delA), P.green);
      ink(g, 'DMA Bulk-Copy Reduce · Delayed wgrad OK', dx0+totalW/2, Y3+H3+52, 21, dmaA*delA, P.green);
    }
    // Zero cross-rank clear wait at the far right
    if (bulkA > .01) {
      const tx = dx0 + totalW + 14;
      const tailW = mix(76, 0, dropA);
      if (tailW > 2) {
        cell(g, [tx, Y3+10, tailW, H3-20], bulkA*(1-dropA), {line:P.coral, st:1.6, dashed:true});
      }
      if (dropA > .15) {
        ink(g, '0 Clear Wait', dx0+totalW, Y3-24, 21, dropA, P.gold, 'right');
      }
    }
  }
}
