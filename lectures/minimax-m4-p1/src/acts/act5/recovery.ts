// Act 5.11–5.12 · Refined 3B1B Cinema Implementation:
// s11: Fast Recovery — 5 Shrinking Restart Bars (T_restart) + Pinned /dev/shm Async Checkpoint Funnel (T_reload)
// s12: Training-to-Inference Causal Pivot — Luminous Training Stack -> 3D Inference Horizon Stage (zero meta signposts)
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {
  Clock, Stage, P, G, at, bezPts, braceH, cell, check, clamp, col, crossGrad, dimTo,
  gradBlock, ink, lin, mix, mono, on, pieGauge, rail, streamDots, surround, swapIn, swapOut, tex,
  vTrel, vTrest, type GradPair, type XY,
} from './kit';

// ── s11 · fast_recovery_devshm_async_ckpt ────────────────────────────────────
export function recovery(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const resA = on(b, 'restart', 30);
  const relA = on(b, 'reload', 30);
  const cppA = on(b, 'cpp', 32);
  const triA = on(b, 'triton', 32);
  const idxA = on(b, 'index', 32);
  const cacA = on(b, 'cache', 32);
  const wrmA = on(b, 'warm', 32);
  const asyA = on(b, 'async', 34);
  const pauA = on(b, 'pause', 30);
  const wgtA = on(b, 'weights', 28);
  const shmA = on(b, 'shm', 34);
  const fluA = on(b, 'flush', 32);
  const ipcA = on(b, 'ipc', 30);
  const losA = on(b, 'loss', 32);

  // Top centered equation floating directly on pure black
  const topTex = `\\text{Crushing }\\;${vTrest}\\;+\\;${vTrel}`;
  tex(g, topTex, 960, 84, 40, {a:Math.max(intro*.8, resA), write:on(b, 'restart', 42)});

  // Spotlight: Left 5 shrinking restart bars active first, then Right /dev/shm funnel leads
  const aL = intro*dimTo(1 - asyA*.68, .28);
  const aR = Math.max(intro*.22, relA*.38, asyA)*dimTo(asyA, .26);

  // Single quiet vertical hairline divider (NO cards, NO dashboard containers!)
  g.line([960, 168, 960, 815], P.axis, 1, intro*.35);

  // ── LEFT SIDE: 5 Shrinking Cold-Start Restart Bars (x = 160..910) ────────
  tex(g, vTrest, 225, 182, 30, {a:aL});
  ink(g, '5× Fast Restart', 288, 182, 24, aL, P.gold, 'left');

  const bars:readonly [string, number, number][] = [
    ['Prebuilt C++', cppA, .26],
    ['Shared Triton', triA, .24],
    ['1×/Node Index', idxA, .20],
    ['Page-Cache Prefetch', cacA, .28],
    ['Collectives + JIT', wrmA, .22],
  ];
  const BX0 = 430, BMAX = 465, BH = 42, BGAP = 104, BY0 = 252;
  bars.forEach(([label, shrinkT, finalFrac], i) => {
    const y = BY0 + i*BGAP;
    const al = aL*clamp((f - i*6)/24);
    ink(g, label, BX0-20, y+BH/2, 21, al, P.gloss, 'right');
    cell(g, [BX0, y, BMAX, BH], al*.40, {line:P.axis, st:1.1, dashed:true});
    const w = mix(BMAX, BMAX*finalFrac, shrinkT);
    crossGrad(g, [BX0, y, w, BH], G.goldOrange, G.blueGreen, shrinkT, al, {fillAlpha:.92});
    if (shrinkT > .15) {
      g.line([BX0+BMAX-8, y+BH/2, BX0+w+12, y+BH/2], P.green, 1.8, al*shrinkT, true);
      check(g, BX0+w/2, y+BH/2, 16, P.bg, al*shrinkT);
    }
  });
  ink(g, 'Cold-Start Latency → Compressed', BX0+BMAX/2, BY0+5*BGAP-22, 20, aL*wrmA, P.gold);

  // ── RIGHT SIDE: Pinned /dev/shm Async Checkpoint Funnel (x = 1020..1765) ─
  tex(g, vTrel, 1085, 182, 30, {a:aR});
  ink(g, 'Async Checkpoint', 1148, 182, 24, aR, P.cyan, 'left');

  const TX0 = 1040, TW = 700, TY = 250, TH = 58;
  const pauseX = TX0 + 235, pauseW = 48;
  gradBlock(g, [TX0, TY, pauseX-TX0-4, TH], P.blue, P.green, aR, {fillAlpha:.92});
  ink(g, 'Train', TX0+(pauseX-TX0)/2, TY+TH/2, 21, aR, P.bg, 'center', 'anchor', 700);
  gradBlock(g, [pauseX, TY, pauseW, TH], P.gold, P.orange, aR*Math.max(.4, pauA), {fillAlpha:.95});
  gradBlock(g, [pauseX+pauseW+4, TY, TX0+TW-(pauseX+pauseW+4), TH], P.blue, P.green, aR, {fillAlpha:.92});
  ink(g, 'Training Resumes Immediately', pauseX+pauseW+4+(TX0+TW-(pauseX+pauseW+4))/2, TY+TH/2, 21, aR, P.bg, 'center', 'anchor', 700);
  if (pauA > .01) {
    ink(g, 'Tiny Copy Pause', pauseX+pauseW/2, TY-22, 20, aR*pauA, P.gold);
  }

  const SHM_X = 1130, SHM_Y = 448, SHM_W = 520, SHM_H = 74;
  if (wgtA > .01) {
    g.zoomRibbon([pauseX, pauseX+pauseW, TY+TH+2], [SHM_X+40, SHM_X+SHM_W-40, SHM_Y-2], P.gold,
      {fill2:P.cyan, line:P.cyan, st:1.5, a:aR*wgtA, fillAlpha:.22, t:wgtA});
    ink(g, 'Weights + Optimizer States', 1425, 378, 20, aR*wgtA, P.lightCyan);
  }

  gradBlock(g, [SHM_X, SHM_Y, SHM_W, SHM_H], P.blue, P.lightCyan, aR*Math.max(.35, shmA), {fillAlpha:.92});
  mono(g, '/dev/shm', SHM_X+SHM_W/2, SHM_Y+24, 24, aR*Math.max(.35, shmA), P.bg);
  ink(g, 'Pinned Local Memory', SHM_X+SHM_W/2, SHM_Y+55, 20, aR*Math.max(.35, shmA), P.bg, 'center', 'anchor', 700);
  if (shmA > .01) {
    surround(g, [SHM_X-5, SHM_Y-5, SHM_W+10, SHM_H+10], P.gold, aR*shmA*(1-fluA*.55)*.92, 1.5);
  }

  const STO_X = 1190, STO_Y = 640, STO_W = 400, STO_H = 62;
  if (fluA > .01) {
    const pFlush:XY[] = [[SHM_X+SHM_W/2, SHM_Y+SHM_H+2], [STO_X+STO_W/2, STO_Y-4]];
    g.line([pFlush[0][0], pFlush[0][1], pFlush[1][0], pFlush[1][1]], P.blue, 2.2, aR*fluA, true);
    streamDots(g, f, at(b, 'flush'), pFlush, 42, 2, P.cyan, aR*fluA, 5.8, 6);
    ink(g, 'Background Flusher', SHM_X+SHM_W/2+20, 580, 20, aR*fluA, P.lightCyan, 'left');
    cell(g, [STO_X, STO_Y, STO_W, STO_H], aR*fluA, {line:P.gloss, st:1.4});
    ink(g, 'Persistent Storage', STO_X+STO_W/2, STO_Y+STO_H/2, 20, aR*fluA, P.white);
  }

  if (ipcA > .01) {
    ink(g, 'No Cross-Process GPU IPC', 1390, 742, 20, aR*ipcA, P.coral);
    g.line([1242, 742, 1538, 742], P.coral, 1.5, aR*ipcA*.75);
  }
  if (losA > .01) {
    ink(g, '更高频存盘 / 极少回退损失', 1390, 784, 21, aR*losA, P.green, 'center', 'anchor', 700);
  }
}

// ── s12 · training_to_inference_bridge (causal pivot, zero meta chapter labels) ─
export function bridge(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const vitA = on(b, 'vit', 26);
  const ultA = on(b, 'ultra', 26);
  const balA = on(b, 'balance', 26);
  const magA = on(b, 'magi', 26);
  const grpA = on(b, 'graph', 26);
  const mfuA = on(b, 'mfu', 32);
  const ettrA = on(b, 'ettr', 32);
  const p1Out = swapOut(b, 'pivot', 20, 8);
  const p2In = swapIn(b, 'pivot', 24);
  const infA = on(b, 'inference', 42);
  const rlA = on(b, 'rl', 32);
  const domA = on(b, 'domestic', 30);
  const flsA = on(b, 'flash', 30);
  const afdA = on(b, 'afd', 30);

  // ── PHASE 1 (0 .. pivot-14 = 820, includes stableFrames[0]=775 at full 1.0):
  // Clean Training Stack sustaining High MFU & High ETTR
  const p1 = intro*p1Out;
  if (p1 > .005) {
    const eq1 = `\\text{Cluster Training Stack}\\;\\Longrightarrow\\;${col(P.green, '\\text{High MFU}')}\\;+\\;${col(P.cyan, '\\text{High ETTR}')}`;
    tex(g, eq1, 960, 90, 38, {a:p1, write:on(b, 'vit', 44)});

    const pillars:readonly [string, GradPair, string, number][] = [
      ['Decoupled ViT + Combined-1F1B', G.blueGreen, '解耦调度', vitA],
      ['Copy-Engine UltraEP', G.goldOrange, '异步副本', ultA],
      ['3-Tier ViT + MagiSparse KL', G.blueCyan, '均衡与预取', Math.max(balA, magA)],
      ['MGraph + /dev/shm Recovery', G.purpleMag, '容错与快启', grpA],
    ];
    const PX = 210, PW = 720, PH = 72, PGAP = 104, PY0 = 248;
    pillars.forEach(([title, [c1, c2], zh, pa], i) => {
      const y = PY0 + i*PGAP;
      const al = p1*Math.max(.35, pa);
      const w = mix(PW*.65, PW, Math.max(.2, pa));
      gradBlock(g, [PX, y, w, PH], c1, c2, al, {fillAlpha:.92});
      ink(g, title, PX+28, y+PH/2, 23, al, P.bg, 'left', 'anchor', 700);
      ink(g, zh, PX+w-24, y+PH/2, 20, al*.90, P.bg, 'right', 'anchor', 700);
    });

    const gA = p1*Math.max(.35, mfuA);
    const mfuVal = mix(.42, .86, mfuA);
    pieGauge(g, 1215, 445, 112, mfuVal, P.green, gA, {fill2:P.cyan});
    ink(g, 'High MFU', 1215, 445, 25, gA, P.bg, 'center', 'anchor', 700);
    ink(g, '算力利用率', 1215, 594, 21, gA*.88, P.green);

    const eA = p1*Math.max(.35, ettrA);
    const ettrVal = mix(.55, .95, ettrA);
    pieGauge(g, 1565, 445, 112, ettrVal, P.cyan, eA, {fill2:P.lightCyan});
    ink(g, 'High ETTR', 1565, 445, 25, eA, P.bg, 'center', 'anchor', 700);
    ink(g, '有效训练工时', 1565, 594, 21, eA*.88, P.cyan);
  }

  // ── PHASE 2 (pivot@834 .. end, includes stableFrames[1]=1938; strict 14f dark breath!):
  if (p2In > .005) {
    // Restored Signature 3D Inference Horizon Floor strictly in open corridor y ≈ 408..516 (zero text hits!)
    const pivF = at(b, 'pivot');
    const cam = makeCam3D({
      yaw:mix(-.22, -.06, lin(f, pivF, Math.max(1, b.row.frames - pivF))),
      pitch:.26, dist:9.2, cx:960, cy:466, scale:860, target:[0, 0, 0],
    });
    drawGrid3D(g, cam, {
      xRange:[-4.8, 4.8], yRange:[-1.3, 1.3], stepX:.96, stepY:.65,
      color:P.blue, borderColor:P.cyan, a:.22*p2In, borderAlpha:.52*p2In, main:true,
    });

    const eq2 = `\\text{Total Compute}\\;=\\;${col(P.blue, '\\text{Training}')}\\;+\\;${col(P.coral, '\\text{Inference (Serving + RL)}')}`;
    tex(g, eq2, 960, 92, 38, {a:p2In, write:on(b, 'pivot', 44)});

    const BX = 200, BW = 1520, BY = 240, BH = 126;
    const expandT = Math.max(p2In*.25, infA*.7, rlA);
    const trainW = BW*mix(.68, .38, expandT);
    const infW = BW - trainW;

    gradBlock(g, [BX, BY, trainW, BH], P.blue, P.lightCyan, p2In*dimTo(1-infA*.58, .38), {fillAlpha:.90});
    ink(g, 'Training Cluster', BX+trainW/2, BY+46, 25, p2In*dimTo(1-infA*.58, .42), P.bg, 'center', 'anchor', 700);
    ink(g, 'High MFU & ETTR', BX+trainW/2, BY+84, 20, p2In*dimTo(1-infA*.58, .42), P.bg, 'center', 'anchor', 700);

    const infX = BX + trainW;
    gradBlock(g, [infX, BY, infW, BH], P.coral, P.orange, p2In, {fillAlpha:.92});
    ink(g, 'Inference Compute Share', infX+infW/2, BY+46, 27, p2In, P.bg, 'center', 'anchor', 700);
    ink(g, 'Online Serving + RL Rollouts', infX+infW/2, BY+86, 21, p2In*Math.max(.55, rlA), P.bg, 'center', 'anchor', 700);

    if (rlA > .01) {
      surround(g, [infX-5, BY-5, infW+10, BH+10], P.gold, p2In*rlA*(1-domA*.45)*.92, 1.5);
    }

    const seamX = infX;
    g.line([seamX, BY-24, seamX, BY+BH+22], P.gold, 2.2, p2In);
    if (expandT > .1) {
      g.line([seamX+38, BY-18, seamX-44, BY-18], P.gold, 2.2, p2In, true);
      ink(g, 'Inference Share Growing', seamX-56, BY-18, 20, p2In, P.gold, 'right');
    }

    const branches:readonly [string, string, string, GradPair, number, number, string][] = [
      ['Domestic Supernode Kernels', '国产超节点算子', P.gold, G.goldOrange, 420, domA, 'domestic'],
      ['MFlashKV (SSD Offload)', 'SSD 卸载与高速缓存', P.cyan, G.blueCyan, 960, flsA, 'flash'],
      ['AFD (Attn–FFN Disagg)', '注意力与前馈解耦', P.green, G.blueGreen, 1500, afdA, 'afd'],
    ];
    const BY2 = 555, BW2 = 460, BH2 = 112;
    const srcX = infX + infW/2, srcY = BY + BH + 6;
    for (const [title, zh, accent, [c1, c2], cxPos, ba, cue] of branches) {
      if (ba <= .005) continue;
      const p0:XY = [srcX, srcY], c1p:XY = [srcX, (srcY+BY2)/2], c2p:XY = [cxPos, (srcY+BY2)/2], p1p:XY = [cxPos, BY2-6];
      g.bezier(p0, c1p, c2p, p1p, accent, {st:2.2, a:p2In*ba, t:ba, arrow:true});
      if (ba > .2) {
        streamDots(g, f, at(b, cue), bezPts(p0, c1p, c2p, p1p, 24), 76, 1, accent, p2In*ba, 5.5, 6);
      }
      cell(g, [cxPos-BW2/2, BY2, BW2, BH2], p2In*ba, {line:accent, st:1.5});
      gradBlock(g, [cxPos-BW2/2, BY2, BW2, 12], c1, c2, p2In*ba, {line:accent, st:0, fillAlpha:.94});
      ink(g, title, cxPos, BY2+48, 23, p2In*ba, P.white, 'center', 'anchor', 700);
      ink(g, zh, cxPos, BY2+84, 20, p2In*ba*.88, accent);
    }

    rail(g, 200, 1720, 742, p2In*.55, P.axis);
    if (domA > .01) {
      braceH(g, 190, 1730, 748, 1, P.gloss, p2In*domA*.65);
      ink(g, 'Section 3.3: Extreme Inference Framework', 960, 790, 22, p2In*domA*.9, P.gloss);
    }
  }
}
