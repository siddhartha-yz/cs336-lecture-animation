// Act 5.11–5.12 · Pure 3B1B Matte Vector Implementation:
// s11: Fast Recovery — 5 Shrinking Restart Bars (T_restart) + Pinned /dev/shm Async Checkpoint Funnel (T_reload)
// s12: Training-to-Inference Causal Pivot — High MFU/ETTR Stack -> Expanding Inference Compute Share (zero meta chapter labels)
import {
  Clock, Stage, P, at, braceH, cell, check, clamp, col, dimTo, ink, matte, mix, mono,
  on, pieGauge, rail, streamDots, tex, vTrel, vTrest, type XY,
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

  // Spotlight: Left 5 shrinking restart bars active first, then Right /dev/shm funnel takes lead
  const aL = intro*dimTo(1 - asyA*.52, .44);
  const aR = Math.max(intro*.22, relA*.38, asyA)*dimTo(asyA, .34);

  // Single quiet vertical hairline divider (NO cards, NO dashboard containers!)
  g.line([960, 168, 960, 815], P.axis, 1, intro*.35);

  // ── LEFT SIDE: 5 Shrinking Cold-Start Restart Bars (x = 160..910) ────────
  tex(g, vTrest, 225, 182, 30, {a:aL});
  ink(g, '五重重启加速 · 5× Fast Restart', 280, 182, 24, aL, P.gold, 'left');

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
    // Quiet dashed ghost of original slow cold-start duration
    cell(g, [BX0, y, BMAX, BH], al*.40, {line:P.axis, st:1.1, dashed:true});
    // Matte gold bar physically compresses leftward as optimization engages!
    const w = mix(BMAX, BMAX*finalFrac, shrinkT);
    matte(g, [BX0, y, w, BH], P.gold, al, {fillAlpha:.86});
    if (shrinkT > .15) {
      g.line([BX0+BMAX-8, y+BH/2, BX0+w+12, y+BH/2], P.green, 1.8, al*shrinkT, true);
      check(g, BX0+w/2, y+BH/2, 16, P.bg, al*shrinkT);
    }
  });
  ink(g, 'Cold-Start Latency → Compressed', BX0+BMAX/2, BY0+5*BGAP-22, 20, aL*wrmA, P.gold);

  // ── RIGHT SIDE: Pinned /dev/shm Async Checkpoint Funnel (x = 1020..1765) ─
  tex(g, vTrel, 1085, 182, 30, {a:aR});
  ink(g, '异步检查点 · Async Checkpoint', 1140, 182, 24, aR, P.cyan, 'left');

  // 1) Top Training Track: continuous matte green, interrupted ONLY by tiny gold copy sliver!
  const TX0 = 1040, TW = 700, TY = 250, TH = 58;
  const pauseX = TX0 + 235, pauseW = 48;
  matte(g, [TX0, TY, pauseX-TX0-4, TH], P.green, aR, {fillAlpha:.84});
  ink(g, 'Train', TX0+(pauseX-TX0)/2, TY+TH/2, 21, aR, P.bg, 'center', 'anchor', 700);
  matte(g, [pauseX, TY, pauseW, TH], P.gold, aR*Math.max(.4, pauA), {fillAlpha:.92});
  matte(g, [pauseX+pauseW+4, TY, TX0+TW-(pauseX+pauseW+4), TH], P.green, aR, {fillAlpha:.84});
  ink(g, 'Training Resumes Immediately', pauseX+pauseW+4+(TX0+TW-(pauseX+pauseW+4))/2, TY+TH/2, 21, aR, P.bg, 'center', 'anchor', 700);
  if (pauA > .01) {
    ink(g, 'Tiny Copy Pause', pauseX+pauseW/2, TY-22, 20, aR*pauA, P.gold);
  }

  // 2) Clean Matte Funnel (zoomRibbon, glow=0) from GPU Pause -> Pinned /dev/shm Slab
  const SHM_X = 1130, SHM_Y = 448, SHM_W = 520, SHM_H = 74;
  if (wgtA > .01) {
    g.zoomRibbon([pauseX, pauseX+pauseW, TY+TH+2], [SHM_X+40, SHM_X+SHM_W-40, SHM_Y-2], P.cyan,
      {line:P.cyan, st:1.6, a:aR*wgtA, fillAlpha:.22, t:wgtA});
    ink(g, 'Weights + Optimizer States', 1425, 378, 20, aR*wgtA, P.lightCyan);
  }

  // Pinned /dev/shm Local Memory Tier Slab (crisp matte cyan + monospace /dev/shm)
  matte(g, [SHM_X, SHM_Y, SHM_W, SHM_H], P.cyan, aR*Math.max(.35, shmA), {fillAlpha:.84});
  mono(g, '/dev/shm', SHM_X+SHM_W/2, SHM_Y+24, 24, aR*Math.max(.35, shmA), P.bg);
  ink(g, 'Pinned Local Memory · 固定内存层', SHM_X+SHM_W/2, SHM_Y+55, 20, aR*Math.max(.35, shmA), P.bg, 'center', 'anchor', 700);

  // 3) Background Flusher streaming asynchronously to Persistent Storage (y = 635..705)
  const STO_X = 1190, STO_Y = 640, STO_W = 400, STO_H = 62;
  if (fluA > .01) {
    const pFlush:XY[] = [[SHM_X+SHM_W/2, SHM_Y+SHM_H+2], [STO_X+STO_W/2, STO_Y-4]];
    g.line([pFlush[0][0], pFlush[0][1], pFlush[1][0], pFlush[1][1]], P.blue, 2.2, aR*fluA, true);
    streamDots(g, f, at(b, 'flush'), pFlush, 42, 3, P.cyan, aR*fluA, 5.5);
    ink(g, 'Background Flusher', SHM_X+SHM_W/2+20, 580, 20, aR*fluA, P.lightCyan, 'left');
    cell(g, [STO_X, STO_Y, STO_W, STO_H], aR*fluA, {line:P.gloss, st:1.4});
    ink(g, 'Persistent Storage · 后台异步刷盘', STO_X+STO_W/2, STO_Y+STO_H/2, 20, aR*fluA, P.white);
  }

  // 4) Crossed-out GPU IPC callout & minimal lost progress note
  if (ipcA > .01) {
    ink(g, 'No Cross-Process GPU IPC', 1390, 742, 20, aR*ipcA, P.coral);
    g.line([1242, 742, 1538, 742], P.coral, 1.5, aR*ipcA*.75);
  }
  if (losA > .01) {
    ink(g, '更高频存盘 · 极少回退损失', 1390, 784, 21, aR*losA, P.green, 'center', 'anchor', 700);
  }
}

// ── s12 · training_to_inference_bridge (causal pivot, zero meta chapter labels) ─
export function bridge(g:Stage, b:Clock) {
  const intro = b.intro(.5);
  const vitA = on(b, 'vit', 26);
  const ultA = on(b, 'ultra', 26);
  const balA = on(b, 'balance', 26);
  const magA = on(b, 'magi', 26);
  const grpA = on(b, 'graph', 26);
  const mfuA = on(b, 'mfu', 32);
  const ettrA = on(b, 'ettr', 32);
  const pivA = on(b, 'pivot', 44);
  const infA = on(b, 'inference', 42);
  const rlA = on(b, 'rl', 32);
  const domA = on(b, 'domestic', 30);
  const flsA = on(b, 'flash', 30);
  const afdA = on(b, 'afd', 30);

  // ── PHASE 1 (0 .. pivot@834, includes stableFrames[0]=775):
  // Clean Training Stack sustaining High MFU & High ETTR
  const p1 = intro*(1-pivA);
  if (p1 > .005) {
    const eq1 = `\\text{Cluster Training Stack}\\;\\Longrightarrow\\;${col(P.green, '\\text{High MFU}')}\\;+\\;${col(P.cyan, '\\text{High ETTR}')}`;
    tex(g, eq1, 960, 90, 38, {a:p1, write:on(b, 'vit', 44)});

    const pillars:readonly [string, string, string, string, number][] = [
      ['Decoupled ViT + Combined-1F1B', P.green, P.bg, '解耦调度', vitA],
      ['Copy-Engine UltraEP', P.gold, P.bg, '异步副本', ultA],
      ['3-Tier ViT + MagiSparse KL', P.cyan, P.bg, '均衡与预取', Math.max(balA, magA)],
      ['MGraph + /dev/shm Recovery', P.purple, P.white, '容错与快启', grpA],
    ];
    const PX = 210, PW = 720, PH = 72, PGAP = 104, PY0 = 248;
    pillars.forEach(([title, fill, fg, zh, pa], i) => {
      const y = PY0 + i*PGAP;
      const al = p1*Math.max(.35, pa);
      const w = mix(PW*.65, PW, Math.max(.2, pa));
      matte(g, [PX, y, w, PH], fill, al, {fillAlpha:.86});
      ink(g, title, PX+28, y+PH/2, 23, al, fg, 'left', 'anchor', 700);
      ink(g, zh, PX+w-24, y+PH/2, 20, al*.88, fg, 'right');
    });

    // Two clean 3B1B Pie Gauges on the right: High MFU & High ETTR
    const gA = p1*Math.max(.35, mfuA);
    const mfuVal = mix(.42, .86, mfuA);
    pieGauge(g, 1215, 445, 112, mfuVal, P.green, gA);
    ink(g, 'High MFU', 1215, 445, 25, gA, P.bg, 'center', 'anchor', 700);
    ink(g, '算力利用率', 1215, 594, 21, gA*.88, P.green);

    const eA = p1*Math.max(.35, ettrA);
    const ettrVal = mix(.55, .95, ettrA);
    pieGauge(g, 1565, 445, 112, ettrVal, P.cyan, eA);
    ink(g, 'High ETTR', 1565, 445, 25, eA, P.bg, 'center', 'anchor', 700);
    ink(g, '有效训练工时', 1565, 594, 21, eA*.88, P.cyan);
  }

  // ── PHASE 2 (pivot@834 .. end, includes stableFrames[1]=1938):
  // Causal evolution: Total Compute Bar where Inference Share expands cleanly!
  if (pivA > .005) {
    const eq2 = `\\text{Total Compute}\\;=\\;${col(P.blue, '\\text{Training}')}\\;+\\;${col(P.coral, '\\text{Inference (Serving + RL)}')}`;
    tex(g, eq2, 960, 92, 38, {a:pivA, write:on(b, 'pivot', 44)});

    // Hero Horizontal Compute Share Bar (x = 200..1720, y = 240..368)
    const BX = 200, BW = 1520, BY = 240, BH = 126;
    // Inference share smoothly expands leftward from 32% -> 62% as narration reaches inference/RL rollouts!
    const expandT = Math.max(pivA*.25, infA*.7, rlA);
    const trainW = BW*mix(.68, .38, expandT);
    const infW = BW - trainW;

    // Training portion (calm matte blue, steady high MFU + ETTR)
    matte(g, [BX, BY, trainW, BH], P.blue, pivA*dimTo(1-infA*.45, .52), {fillAlpha:.84});
    ink(g, 'Training Cluster', BX+trainW/2, BY+46, 25, pivA*dimTo(1-infA*.45, .55), P.white, 'center', 'anchor', 700);
    ink(g, 'High MFU · High ETTR', BX+trainW/2, BY+84, 20, pivA*dimTo(1-infA*.45, .55), P.lightCyan);

    // Expanding Inference portion (vivid matte coral)
    const infX = BX + trainW;
    matte(g, [infX, BY, infW, BH], P.coral, pivA, {fillAlpha:.88});
    ink(g, 'Inference Compute Share', infX+infW/2, BY+46, 27, pivA, P.white, 'center', 'anchor', 700);
    ink(g, 'Online Serving + RL Rollouts', infX+infW/2, BY+86, 21, pivA*Math.max(.55, rlA), P.white);

    // Crisp leftward expansion arrow on the split seam showing Inference eating more compute
    const seamX = infX;
    g.line([seamX, BY-24, seamX, BY+BH+22], P.gold, 2.2, pivA);
    if (expandT > .1) {
      g.line([seamX+38, BY-18, seamX-44, BY-18], P.gold, 2.2, pivA, true);
      ink(g, 'Inference Share Growing', seamX-56, BY-18, 20, pivA, P.gold, 'right');
    }

    // ── Three Inference Architecture Branches fanning out cleanly below ───────
    const branches:readonly [string, string, string, number, number][] = [
      ['Domestic Supernode Kernels', '国产超节点算子', P.gold, 420, domA],
      ['MFlashKV · SSD Offload', 'SSD 卸载与高速缓存', P.cyan, 960, flsA],
      ['AFD · Attn–FFN Disagg', '注意力与前馈解耦', P.green, 1500, afdA],
    ];
    const BY2 = 555, BW2 = 460, BH2 = 112;
    const srcX = infX + infW/2, srcY = BY + BH + 6;
    for (const [title, zh, accent, cxPos, ba] of branches) {
      if (ba <= .005) continue;
      // Clean matte curved fanout line from Inference bar -> each mechanism
      g.bezier([srcX, srcY], [srcX, (srcY+BY2)/2], [cxPos, (srcY+BY2)/2], [cxPos, BY2-6], accent,
        {st:2.2, a:pivA*ba, t:ba, arrow:true});
      // Crisp hollow cell with colored top accent bar (pure 3B1B, zero glass card!)
      cell(g, [cxPos-BW2/2, BY2, BW2, BH2], pivA*ba, {line:accent, st:1.6});
      matte(g, [cxPos-BW2/2, BY2, BW2, 10], accent, pivA*ba, {line:accent, st:0, fillAlpha:.92});
      ink(g, title, cxPos, BY2+46, 23, pivA*ba, P.white, 'center', 'anchor', 700);
      ink(g, zh, cxPos, BY2+82, 20, pivA*ba*.88, accent);
    }

    // Quiet bottom axis cue for the pivot
    rail(g, 200, 1720, 742, pivA*.55, P.axis);
    if (domA > .01) {
      braceH(g, 190, 1730, 748, 1, P.gloss, pivA*domA*.65);
      ink(g, 'Section 3.3 · Extreme Inference Framework', 960, 790, 22, pivA*domA*.9, P.gloss);
    }
  }
}
